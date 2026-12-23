import React, { useEffect, useState, useContext } from 'react'
import Appbar from '../../../components/Navbar'
import './UserManagement.css'
import axios from 'axios'
import HomeIcon from '@mui/icons-material/Home';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import Paper from '@mui/material/Paper';
import InputBase from '@mui/material/InputBase';
import IconButton from '@mui/material/IconButton';
import SearchIcon from '@mui/icons-material/Search';
import Add from '../../../images/Plus.svg';
import { useNavigate } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import LoadSpinner from '../../../components/LoadSpinner/LoadSpinner';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {Dialog,DialogTitle,DialogContent,DialogActions} from '@mui/material';
import Cross1 from '../../../images/Cross1.svg';
import { Button, Select, Popconfirm, message } from 'antd';
import ok from '../../../images/ok.svg'
import ng from '../../../images/ng.svg'
import LockResetIcon from '@mui/icons-material/LockReset';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { useApp } from '../../../contexts/AppContext';

export default function UserManagement() {

    const navigate = useNavigate()
    const {IP_ADDRESS} = useApp();

    const [loader,setLoader] = useState(false)

    const [resetUser, setResetUser] = useState();
    const [resetCredentials, setResetCredentials] = useState({
        email: '',
        password: ''
    });
    const [modelInputVerify, setModelInputVerify] = useState([false, false])

    const [passwordVisible, setPasswordVisible] = useState(false);

    const [userData,setUserData] = useState([])

    const get_profiles = ()=>{
        axios.get(`${IP_ADDRESS}/api/users/get_profiles`)
            .then((res)=>{
            setUserData(res?.data)
            setLoader(false)
          }).catch((error)=>{
            console.log("Error:",error);
        })
    }

    useEffect(()=>{
        setLoader(true)
        get_profiles();
    },[])

    const [usersPage, setUsersPage] = useState(0);
    const handleUsersPageChange = (newPage) => {
      setUsersPage(newPage);
    };

    const [searchTerm, setSearchTerm] = useState('');
    const filteredData = userData?.filter((data) =>
        data?.firstname?.toLowerCase().includes(searchTerm?.toLowerCase()) || data?.lastname?.toLowerCase().includes(searchTerm?.toLowerCase()) || data?.email?.toLowerCase().includes(searchTerm?.toLowerCase()) || data?.role?.toLowerCase().includes(searchTerm?.toLowerCase())
    );

    const [dialog,setDialog] = useState(false)

    const [newUsers, setNewUsers] = useState([
        {firstname:'', lastname:'', mail: '', password: '', role: '' }
    ]);

    const handleFirstNameChange = (index, event) => {
        const updatedUsers = [...newUsers];
        updatedUsers[index].firstname = event.target.value;
        setNewUsers(updatedUsers);
    };

    const handleLastNameChange = (index, event) => {
        const updatedUsers = [...newUsers];
        updatedUsers[index].lastname = event.target.value;
        setNewUsers(updatedUsers);
    };

    const handleMailChange = (index, event) => {
        const updatedUsers = [...newUsers];
        updatedUsers[index].mail = event.target.value;
        setNewUsers(updatedUsers);
    };

    const handlePasswordChange = (index, event) => {
        const updatedUsers = [...newUsers];
        updatedUsers[index].password = event.target.value;
        setNewUsers(updatedUsers);
    };

    const handleRoleChange = (index, newRole) => {
        const updatedUsers = [...newUsers];
        updatedUsers[index].role = newRole;
        setNewUsers(updatedUsers);
    };

    const handleAddUserField = () => {
        setNewUsers([...newUsers, { firstname:'', lastname:'', mail: '', password: '', role: '' }]);
    };

    const handleRemoveUserField = (index) => {
        const updatedUsers = [...newUsers];
        updatedUsers.splice(index, 1);
        setNewUsers(updatedUsers);
    };

    const handleCancelDialog = () => {
        setDialog(false);
        setNewUsers([{name:'', mail: '', password: '', role: '' }]);
    };

    const handleSubmitDialog = async () => {
        for (const user of newUsers) {
            try {
                const res = await fetch(`${IP_ADDRESS}/api/users/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        firstname: user?.firstname,
                        lastname: user?.lastname,
                        access: user?.role,
                        email: user?.mail,
                        password: user?.password,
                        conformpassword: user?.password,
                    }),
                });

                const data = await res.json();
                // console.log("User Creation Response:", data)

                if (res.status === 409) {
                    message.error(`User ${user?.mail} already exists`);
                } else if (res.status === 400 && data?.message === "Invalid email format") {
                    message.warning(`Invalid email format for user ${user?.mail}`);
                } else if (res.ok) {
                    message.success(`User ${user?.firstname} ${user?.lastname} added successfully`);
                } else {
                    message.error(data?.message || "Failed to add user");
                }

                get_profiles();
            } catch (err) {
                console.error(`Error adding user ${user?.firstname}:`, err);
                message.error("Something went wrong");
            }
        }

        setDialog(false);
        setNewUsers([{ firstname: "", lastname: "", mail: "", password: "", role: "" }]);
    };


    const roles = ["Admin","Super Admin","Operator"]

    const rolePermissions = {
        "Admin": {
        adduser: true,
        modifyconfig: false,
        read: true
        },
        "Super Admin": {
        adduser: true,
        modifyconfig: true,
        read: true
        },
        "Operator": {
        adduser: false,
        modifyconfig: false,
        read: true
        }
    };

    const [permissionDialog,setPermissionDialog] = useState(false)

    const [roleValue, setRoleValue] = useState('Super Admin');

    const handleRoleValueChange = (newRole) => {
        setRoleValue(newRole);
    };

      // Access settings based on selected role
    const accessSettings = rolePermissions[roleValue];
     
    const resetPassword = async () => {
        const { email, password } = resetCredentials;

        // Frontend validation
        if (!email || !password) {
            setModelInputVerify([!email, !password]);
            return;
        }

        try {
            const res = await axios.post(
            `${IP_ADDRESS}/api/users/reset_password`,
            resetCredentials
            );

            message.success(res?.data || "Password reset successfully");

            setResetUser(undefined);
            setResetCredentials({ email: "", password: "" });
            setModelInputVerify([false, false]);

        } catch (err) {
            console.error(err);

            message.error(
            err?.response?.data?.message ||
            "Failed to reset password. Please try again."
            );
        }
    };


    const deleteUser = (email) =>{
        // console.log(email);
        if(email!=undefined && email.length){
            axios.post(`${IP_ADDRESS}/api/users/delete_user`,{
                email: email
            }).then((res)=>{
                // console.log(res?.data);
                get_profiles();
            }).catch((err)=>{
                console.log(err);
            })
        }
    }

    return (
        <>
            <div className='user_main'>
                <div style={{width:'100%',display:'flex',flexDirection:'column',alignItems:'center'}}>
                    <div className='user_head_main_box'>
                        <div className='user_head_box'>
                            
                            <p className='user_head_text'>User management</p>
                        </div>
                        <div className='user_head_right_box'>

                            {/* search bar (mui) */}
                            <Paper
                                component="form"
                                className='user_portal_search_bar'
                                sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: 346,backgroundColor:'#fff',height:40 ,borderRadius:'6px',boxShadow:'none'}}
                                >
                                <InputBase
                                    sx={{ ml: 1, flex: 1 }}
                                    placeholder="Search by Mail ID, User Role"
                                    inputProps={{ 'aria-label': 'Search by Email, Role' }}
                                    onChange={(e) => {setSearchTerm(e.target.value); setUsersPage(0);}}
                                    value={searchTerm}
                                />  
                                <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
                                    <SearchIcon />
                                </IconButton>
                            </Paper>

                            <button className='configure_add_models_button' onClick={()=>setDialog(true)}>
                                <img src={Add} alt='addparts' />
                                <p>Add User</p>
                            </button>

                        </div>
                    </div>

                    <div className='user_list_table_container'>
                        <p className='user_list_table_head_text'>Users</p>
                        <table className='user_list_table'>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Username</th>
                                    <th>Mail ID</th>
                                    <th>User Role</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            {false ? 
                                (
                                    <tbody>
                                        <tr>
                                            <td align="center" colSpan={5}>
                                                <LoadSpinner height='100%' />
                                            </td>
                                        </tr>
                                    </tbody>
                                ) : filteredData?.length ? 
                                (
                                    <>
                                        <tbody className='user_list_sub_table'>
                                            {filteredData?.slice(usersPage * 5, (usersPage + 1) * 5).map((data, index) => {
                                                return (
                                                <tr key={index} className='user_list_sub_table_tr'>
                                                    <td>{data?.id}</td>
                                                    <td>{data?.firstname+' '+data?.lastname}</td>
                                                    <td>{data?.email}</td>
                                                    <td style={{color:'#395DAB',fontWeight:'600',cursor:'pointer'}} >{data?.access}</td>
                                                    {/* {data?.access == 'Super Admin' ? 
                                                        <td className='user_list_sub_table_access'>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <AddCircleOutlineIcon sx={{color:'#85939d'}}/>
                                                                <p>Add Users</p>
                                                            </div>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <SettingsIcon sx={{color:'#85939d'}}/>
                                                                <p>Master creation & editing</p>
                                                            </div>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <VisibilityIcon sx={{color:'#85939d'}}/>
                                                                <p>Inspection Dashboard</p>
                                                            </div>                                                           
                                                        </td> : data?.access== 'Admin'?
                                                        <td className='user_list_sub_table_access'>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <AddCircleOutlineIcon sx={{color:'#85939d'}}/>
                                                                <p>Add Users</p>
                                                            </div>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <VisibilityIcon sx={{color:'#85939d'}}/>
                                                                <p>Inspection Dashboard</p>
                                                            </div>                                                           
                                                        </td> :
                                                        <td className='user_list_sub_table_access'>
                                                            <div className='user_list_sub_table_icon_text'>
                                                                <VisibilityIcon sx={{color:'#85939d'}}/>
                                                                <p>Inspection Dashboard</p>
                                                            </div>                                                           
                                                        </td>
                                                    } */}
                                                    <td>
                                                        <div style={{display:'flex', gap:'10px'}}>
                                                            <button className='configure_add_models_button' style={{width:'auto'}} onClick={()=> {setResetUser(data); setResetCredentials({email:data?.email, password:''})}}>
                                                                <LockResetIcon style={{color:'white'}}/>
                                                                <p>Reset Password</p>
                                                            </button>
                                                            <Popconfirm
                                                                title="Delete the task"
                                                                description="Are you sure to delete this user?"
                                                                
                                                                onConfirm={()=>deleteUser(data?.email)}
                                                            >
                                                                <Button danger style={{height:'40px'}}>Delete User</Button>
                                                            </Popconfirm>
                                                        </div>

                                                    </td>
                                                </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot>
                                            <td colSpan={5} style={{padding:'0px'}}>
                                                <div className='tfoot'>
                                                <p style={{fontSize:'14px',fontWeight:'500',lineHeight:'20px',letterSpacing:'1%',color:'#A0A8B0'}}>Page {usersPage + 1} of {Math.ceil(filteredData.length / 5)}</p>
                                                <div className='paginated_right'>
                                                    {usersPage === 0 ? <ChevronLeftIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} /> : <ChevronLeftIcon onClick={() => handleUsersPageChange(usersPage - 1)} style={{ cursor: 'pointer',color:'#707784' }} />}
                                                    {Array.from({ length: Math.ceil(filteredData.length / 5) }).map((_, index) => {
                                                    // Calculate the start and end pages for the current group of 5 pages
                                                    const startPage = Math.floor(usersPage / 5) * 5; // Calculate the start page of the current group
                                                    const endPage = Math.min(startPage + 4, Math.ceil(filteredData.length / 5) - 1); // Calculate the end page of the current group
                                                    
                                                    // Render page numbers within the current group
                                                    if (index >= startPage && index <= endPage) {
                                                        return (
                                                        <div className={index === usersPage ? 'pagenum' : 'pagenum1'} key={index} onClick={() => handleUsersPageChange(index)}>
                                                            <p>{index + 1}</p>
                                                        </div>
                                                        );
                                                    }
                                                    // Render null for page numbers outside the current group
                                                    return null;
                                                    })}
                                                    {usersPage + 1 === Math.ceil(filteredData.length / 5) ? <ChevronRightIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} /> : <ChevronRightIcon onClick={() => handleUsersPageChange(usersPage + 1)} style={{ cursor: 'pointer',color:'#707784' }} />}
                                                </div>
                                                </div>
                                            </td>
                                        </tfoot>
                                    </>
                                ) : 
                                (
                                    <tbody>
                                        <tr>
                                        <td colSpan={5}>
                                            <h2 style={{textAlign:'center'}}>No Users</h2>
                                        </td>
                                        </tr>
                                    </tbody>
                                )}
                        </table>
                    </div>
                </div>
            </div>

            
            <div className="inspection_compare_popup" style={{display: resetUser==undefined?'none':'flex'}}>
                
                <div className="popup_content" style={{width:'500px', height:'max-content'}}>
                    <button className="close_button" style={{marginTop:'5px'}} onClick={()=>{setResetUser(undefined);}}>×</button>
                    <div className='inspection_main_head' style={{justifyContent:'flex-start', gap:'10px', fontWeight:'bold', fontSize:'18px'}}>
                        <div className="Shape"></div>
                        <p>Reset Password</p>
                    </div>
                    <div className="Vector-1"></div>
                        <div className="status_container" style={{marginTop:"20px", textAlign:'center'}}>
                        <b className='loadmodellabel' style={{width:'100%', color:'#36b37e'}}>Enter new password to reset the {resetUser?.firstname+' '+resetUser?.lastname} account.</b>
                        {/* {settingsErr?<b style={{color:'#ff5630', margin:'0 auto'}}>(Authentication failed, Please try again)</b>:null} */}
                        <div className="Input-with-label" >
                                <label className="loadmodellabel">
                                    Email
                                </label>
                                <input className="loadrecipeInput" value={resetCredentials.email} placeholder='Please enter email' />
                                
                                <label style={{fontSize:'12px', color:'red', display: modelInputVerify[0]?'block':'none'}}>Please enter Email</label>
                            </div>
                            <div className="Input-with-label">
                                <label className="loadmodellabel">Password</label>

                                <div className="password-field">
                                    <input
                                    type={passwordVisible ? "text" : "password"}
                                    placeholder="Enter your password"
                                    className="password-input"
                                    value={resetCredentials.password}
                                    onChange={(e) =>
                                        setResetCredentials((prev) => ({
                                        ...prev,
                                        password: e.target.value,
                                        }))
                                    }
                                    />

                                    <button
                                    type="button"
                                    className="password-icon"
                                    onClick={() => setPasswordVisible(!passwordVisible)}
                                    >
                                    {passwordVisible ? (
                                        <VisibilityOutlinedIcon />
                                    ) : (
                                        <VisibilityOffOutlinedIcon />
                                    )}
                                    </button>
                                </div>

                                {modelInputVerify[1] && (
                                    <span className="password-error">Please enter Password</span>
                                )}
                            </div>



                            <footer style={{display:'flex', width:'100%', justifyContent:'space-around', textAlign:'center'}}>
                                <button className='configure_add_models_button' style={{width:'auto'}} onClick={()=> {resetPassword();}}>
                                    <LockResetIcon style={{color:'white'}}/>
                                    <p>Reset Password</p>
                                </button>
                            </footer>
                        </div>
                    
                </div>

            </div>

        {/* dialog box for adding users*/}

        <Dialog open={dialog}
        PaperProps={{
        style: {
            background:  '#fff' ,
            padding:'24px',
            margin:'0px',
            borderRadius:'10px',
            boxShadow:' 0 4px 16px 0 rgba(0, 0, 0, 0.08)',
            border:'solid 1px #f4f5f6',
            width: '960px',
            height: '640px'
        },
        }}>



            <DialogTitle sx={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:'0px',margin:'0px 0px 14px 0px'}}>
                <div className='dialog_title_left'>
                    <div className='dialog_title_box' style={{width:'8px'}}></div>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623'}}>Add User</p>
                </div>
                <div className='dialog_title_right' onClick={()=> setDialog(false)} style={{cursor:'pointer'}}>
                    <img src={Cross1} alt='cross1' />
                </div>
            </DialogTitle>



            <DialogContent sx={{padding:'0px',margin:'0px'}}>
                <div className='dialog_line'></div> 

                <div className='configure_dialog_content_main' style={{gap:"12px"}}>
                {newUsers.map((user, index) => (
                    <React.Fragment key={index}>
                    <div className='dialog_edit_input'>
                        <p className='dialog_edit_input_text'>First Name</p>
                        <input type='text' className='dialog_edit_input_field' value={user.firstname} onChange={(e) => handleFirstNameChange(index, e)} />
                    </div>
                    <div className='dialog_edit_input'>
                        <p className='dialog_edit_input_text'>Last Name</p>
                        <input type='text' className='dialog_edit_input_field' value={user.lastname} onChange={(e) => handleLastNameChange(index, e)} />
                    </div>
                    <div className='dialog_edit_input'>
                        <p className='dialog_edit_input_text'>Mail ID</p>
                        <input type='text' className='dialog_edit_input_field' value={user.mail} onChange={(e) => handleMailChange(index, e)} />
                    </div>
                    <div className='dialog_edit_input'>
                        <p className='dialog_edit_input_text'>Password</p>
                        <input type='text' className='dialog_edit_input_field' value={user.password} onChange={(e) => handlePasswordChange(index, e)} />
                    </div>
                
                    <div className="dialog_edit_input">
                        <div className='dialog_edit_input_permission_list' >
                            <p className="dialog_edit_input_text">User Role</p>
                            <p className="dialog_edit_input_permission_text" onClick={() => setPermissionDialog(true)} style={{cursor:'pointer'}}>View User Permission</p>
                        </div>
                        <Select
                            mode="single"
                            showSearch
                            allowClear
                            placeholder="Search by User Role"
                            value={user.role}
                            onChange={(newRole) => handleRoleChange(index, newRole)}
                            style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            border: 'solid 1px #D3D6DA',
                            backgroundColor: '#fff',
                            fontFamily: 'Inter',
                            fontSize: '16px',
                            fontWeight: 'normal',
                            fontStretch: 'normal',
                            fontStyle: 'normal',
                            lineHeight: '1.38',
                            letterSpacing: 'normal',
                            textAlign: 'left',
                            color: '#232B39',
                            height:'48px'
                            }}
                            options={roles?.map((item) => ({
                                value: item,
                                label: item,
                            }))}
                            dropdownStyle={{ zIndex: 1300 }}
                            notFoundContent={null}
                        />
                        {newUsers.length > 1 && (
                            <div className="dialog_edit_input" style={{ cursor: 'pointer', marginTop: '10px' }}>
                                <p className="dialog_edit_input_add_part" onClick={() => handleRemoveUserField(index)} style={{ color: '#FF5630' }}>
                                    - Remove User
                                </p>
                            </div>
                        )}
                    </div>
                    </React.Fragment>
                ))}
                
                    <div className="dialog_edit_input" style={{cursor:'pointer'}}>
                        <p className="dialog_edit_input_add_part" onClick={handleAddUserField}>
                            + Add Another User
                        </p>
                    </div>
                </div> 


            </DialogContent>


        <DialogActions sx={{padding:'0px', display:'flex',flexDirection:'row',gap:'12px',margin:'0px'}}>

            <button onClick={handleCancelDialog} style={{margin:'0px' }} type='button' className='config_cancel_button' >
                Cancel
            </button>

            <button onClick={handleSubmitDialog} style={{margin:'0px', pointerEvents: newUsers.some(user => !user.firstname || !user.lastname || !user.mail || !user.password || !user.role) && 'none', backgroundColor : newUsers.some(user => !user.firstname || !user.lastname || !user.mail || !user.password || !user.role) ? '#e5e7eb' : '#395dab' , color: newUsers.some(user => !user.mail || !user.password || !user.role) ? '#101623' : '#fff' }} type='button' className='config_submit_button' >
                Save User(s)
            </button>

        </DialogActions>

        </Dialog>

        {/* dialog box for adding users */}



        {/* dialog box for viewing permissions*/}

        <Dialog open={permissionDialog}
        PaperProps={{
        style: {
            background:  '#fff' ,
            padding:'24px',
            margin:'0px',
            borderRadius:'10px',
            boxShadow:' 0 4px 16px 0 rgba(0, 0, 0, 0.08)',
            border:'solid 1px #f4f5f6',
            width: '960px',
            height: '545px'
        },
        }}>



            <DialogTitle sx={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:'0px',margin:'0px 0px 14px 0px'}}>
                <div className='dialog_title_left'>
                    <div className='dialog_title_box' style={{width:'8px'}}></div>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623'}}>User Permissions</p>
                </div>
                <div className='dialog_title_right' onClick={()=> setPermissionDialog(false)} style={{cursor:'pointer'}}>
                    <img src={Cross1} alt='cross1' />
                </div>
            </DialogTitle>



            <DialogContent sx={{padding:'0px',margin:'0px'}}>
                <div className='dialog_line'></div> 

                <Select
                    mode="single"
                    showSearch
                    allowClear
                    placeholder="Search by User Role"
                    value={roleValue}
                    onChange={(newRole) => handleRoleValueChange(newRole)}
                    style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '8px',
                    border: 'solid 1px #D3D6DA',
                    backgroundColor: '#fff',
                    fontFamily: 'Inter',
                    fontSize: '16px',
                    fontWeight: 'normal',
                    fontStretch: 'normal',
                    fontStyle: 'normal',
                    lineHeight: '1.38',
                    letterSpacing: 'normal',
                    textAlign: 'left',
                    color: '#232B39',
                    height:'48px',
                    marginTop:'24px'
                    }}
                    options={roles?.map((item) => ({
                        value: item,
                        label: item,
                    }))}
                    dropdownStyle={{ zIndex: 1300 }}
                    notFoundContent={null}
                />

                <div className='dialog_settings_box'>
                    <p className='dialog_settings_box_text'>Settings</p>
                </div>

                <div className='dialog_settings_items'>
                    <div className='dialog_settings_item'>
                    <p className='dialog_settings_item_text'>Add Users</p>
                    {accessSettings.adduser ? <img src={ok} alt='ok' /> : <img src={ng} alt='ng'  />}
                    </div>
                    <div className='dialog_settings_item'>
                    <p className='dialog_settings_item_text'>Master creation & editing</p>
                    {accessSettings.modifyconfig ? <img src={ok} alt='ok' /> : <img src={ng} alt='ng' />}
                    </div>
                    <div className='dialog_settings_item'>
                    <p className='dialog_settings_item_text'>Inspection Dashboard</p>
                    {accessSettings.read ? <img src={ok} alt='ok' /> : <img src={ng} alt='ng'  />}
                    </div>
                </div>

            </DialogContent>


        <DialogActions sx={{padding:'0px', display:'flex',flexDirection:'row',gap:'12px',margin:'0px'}}>


            <button onClick={() => setPermissionDialog(false)} style={{margin:'0px',backgroundColor:'#395dab',color:'#fff' }} type='button' className='config_submit_button' >
                OK
            </button>

        </DialogActions>

        </Dialog>

        {/* dialog box for viewing permissions */}

        </>
    )
}
