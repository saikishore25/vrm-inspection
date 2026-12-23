import './UserSelectionPage.css';
import hypervise_login from '../../images/hypervise_login.png';
import {useNavigate} from 'react-router-dom';
import Card from '../../components/cards/Card.js';
import { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { useApp } from '../../contexts/AppContext.js';

export default function UserSelectionPage() {
    const navigate = useNavigate();

      const {IP_ADDRESS} = useApp()
    
     const [user,setUser] = useState([])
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
                setUser(res.data)
                // console.log(user);
                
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
    <div className='userselectionpage_main'>
        <div className='userselectionpage_main_left'>
            <img src={hypervise_login} alt='Hypervise' className='userselectionpage_main_left_img'/>
        </div>
        <div className='userselectionpage_main_right'>
            <Card title="Hi There!" value="Please select the required screen to continue" parentClassName="userselectionpage_main_right_title_text" childClassName="userselectionpage_main_right_title" childClassName2="userselectionpage_main_right_text"/>
            <div className='userselectionpage_main_right_btns'>
                <button className='userselectionpage_main_right_btn' onClick={() => navigate('/inspection')}>Inspection Software</button>
                <div className='userselectionpage_main_right_line'></div>
                {/* <button className='userselectionpage_main_right_btn' onClick={() => navigate('/overview')}>Analytics Dashboard</button> */}
                {(user[0]?.access === "Super Admin" || user[0]?.access === "Admin") && (
                    <button className='userselectionpage_main_right_btn' onClick={() => navigate('/dashboard')}>Analytics Dashboard</button>
                )}
            </div>
        </div>
    </div>
  )
}
