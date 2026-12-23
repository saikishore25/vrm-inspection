import React,{useContext, useEffect} from 'react'
import {Tooltip} from '@mui/material';
import './Appbar.css';
import {useNavigate} from 'react-router-dom';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Logout from '@mui/icons-material/Logout';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import hypervise_head_blue from '../../images/hypervise-blue.png';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import Paper from '@mui/material/Paper';
import InputBase from '@mui/material/InputBase';
import SearchIcon from '@mui/icons-material/Search';
import {MyContext} from '../../App'
import axios from 'axios';

export default function Appbar() {
  const IP_ADDRESS = useContext(MyContext);
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = Boolean(anchorEl);
  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  const logout = () =>{
    navigate('/login')
  }

  const [datacred,setDatacred] = React.useState([[]])
  useEffect(()=>{
      axios.get(IP_ADDRESS + '/api/users/myprofile',{
          headers:{
              'x-token' : localStorage.getItem('token')
          }
      }).then( (res)=> {
        if(res.data==='Server Error' || res.data==='no token present' || res.data==='User logged out' || res.data==='Invalid Credentials'){
          localStorage.setItem('token',null)
          navigate('/login')
        }
          setDatacred(res.data)
      }).catch((err)=>{
        localStorage.setItem('token',null)
        navigate('/login')
      })
      if(localStorage.getItem('token')=='Email not found' || localStorage.getItem('token')=='Invalid Creadentials' || localStorage.getItem('token')=='null' || localStorage.getItem('token')==null)
      {
        navigate('/login')
      }
  },[])

  return (
    <>
      <div className='nav' >            

        {/* <div style={{display:'flex',flexDirection:'row',gap:'93px'}}>  */}
        <img src={hypervise_head_blue} alt='hypervise' style={{height:'36px', width:'141px',cursor:'pointer',marginLeft:'32px'}} onClick={()=>navigate('/')}/>

{/* 
            <Paper
              component="form"
              sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: 400,backgroundColor:'#f4f5f7',marginTop:'10px',marginBottom:'10px' }}
            >
              <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
                <SearchIcon />
              </IconButton>
              <InputBase
                sx={{ ml: 1, flex: 1 }}
                placeholder="What are you looking for"
                inputProps={{ 'aria-label': 'what are you looking for' }}
              />  
            </Paper>
          </div> */}


        <p className='NAV_HEAD_TEXT'>VRM METAZINE PARTS INSPECTION</p>

        {/* right-side components */}
        <div className='right-list-items'>
            <Tooltip title="Account settings">
              <IconButton
                onClick={handleClick}
                size="small"
                sx={{ ml: 2, borderRadius:0}}
                aria-controls={open ? 'account-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={open ? 'true' : undefined}
              >
                {/* large screen menu */}
                <div className='profile_main'>
                <img src='/vrm_logo.jpg' alt='tata-symbol'  style={{width:'45px',height:'38px'}} />
                <div className='profile_sub'>
                    <p style={{fontWeight:'bold',fontSize:'14px',color:'#101623',lineHeight:'20px',letterSpacing:'1%',textAlign:'left'}}>Vijay Rolling Mills</p>
                    <p style={{fontSize:'12px',lineHeight:'16px',letterSpacing:'1%',color:'#A0A8B0'}}>{datacred[0]?.access}</p>
                  </div>
                  <ExpandMoreIcon style={{width:'24px',height:'24px',color:'#A0A8B0',marginLeft:'0px'}} />
                </div>

                {/* responsive menu */}
                <div className='responsive_profile_main'>
                <img src='/vrm_logo' alt='tata-symbol'  style={{width:'45px',height:'38px'}} className='taco_img'/>
                <p style={{fontWeight:'bold',fontSize:'14px',color:'#101623',lineHeight:'20px',letterSpacing:'1%',textAlign:'left'}}>Vijay Rolling Mills</p>
                  <ExpandMoreIcon style={{width:'24px',height:'24px',color:'#A0A8B0'}} />
                </div>

              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={anchorEl}
              id="account-menu"
              open={open}
              onClose={handleClose}
              onClick={handleClose}
              PaperProps={{
                elevation: 0,
                sx: {
                  overflow: 'visible',
                  filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                  mt: 1.5,
                  '& .MuiAvatar-root': {
                    width: 32,
                    height: 32,
                    ml: -0.5,
                    mr: 1,
                  },
                  '&::before': {
                    content: '""',
                    display: 'block',
                    position: 'absolute',
                    top: 0,
                    right: 14,
                    width: 10,
                    height: 10,
                    bgcolor: 'background.paper',
                    transform: 'translateY(-50%) rotate(45deg)',
                    zIndex: 0,
                  },
                },
              }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem onClick={() => {
                  handleClose();
                }
              } sx={{color:'#232b39',fontSize:'16px',fontWeight:'500',lineHeight:'22px'}} className='responsive_menuitem'>
                <ListItemIcon>
                  <AccountCircleIcon fontSize="small"  style={{color:'#232b39'}}/>
                </ListItemIcon>
                Super Admin
              </MenuItem>
              {/* <MenuItem onClick={handleClose} sx={{color:'#232b39',fontSize:'16px',fontWeight:'500',lineHeight:'22px'}}>
                Change Password
              </MenuItem> */}
              {datacred[0]?.access!='Operator' && datacred[0]?.access!='Admin' && <MenuItem onClick={() => {
                  navigate('/user')
                }
              } sx={{color:'#232b39',fontSize:'16px',fontWeight:'500',lineHeight:'22px'}}>
                <ListItemIcon>
                  <AccountCircleIcon fontSize="small"  style={{color:'#232b39'}}/>
                </ListItemIcon>
                User Portal
              </MenuItem>}
              <MenuItem onClick={() => {
                  handleClose();
                  logout();
                }
              } sx={{color:'#FF5630',fontSize:'16px',fontWeight:'500',lineHeight:'22px'}}>
                <ListItemIcon>
                  <Logout fontSize="small"  style={{color:'#FF5630'}}/>
                </ListItemIcon>
                Signout
              </MenuItem>
            </Menu>
        </div> 
      </div>
    </>
  )
}
