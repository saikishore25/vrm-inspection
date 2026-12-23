import React,{useContext, useEffect} from 'react'
import { Outlet, useNavigate} from 'react-router-dom';
import './MiniDrawer.css'
import hypervise_head_blue from '../../images/hypervise-blue.png'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import InsightsIcon from '@mui/icons-material/Insights';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import SettingsIcon from '@mui/icons-material/Settings';
import LogoutIcon from '@mui/icons-material/Logout';
import axios from 'axios';
import MobileMenu from '../MobileMenu/MobileMenu';
import Home_Blue from '../../images/home-blue.svg';
import Home_Black from '../../images/home-black.svg';
import Reports_Blue from '../../images/reports-blue.svg';
import Reports_Black from '../../images/reports-black.svg';
import Configure_Dark from '../../images/Configure_Dark.svg';
import Configure_Light from '../../images/Configure_Light.svg';
import Analytics_Dark from '../../images/Analytics_Dark.svg';
import Analytics_Light from '../../images/Analytics_Light.svg';
import SearchIcon from '@mui/icons-material/Search';
import {MyContext} from '../../App'

function MiniDrawer() {
    const IP_ADDRESS = useContext(MyContext);
    const navigate = useNavigate();
    const innerWidth = window.innerWidth<601

    const logout = () => {
        localStorage.setItem('token',null);
        navigate("/login");
        // const link = document.createElement('a');
        // link.href = '/login';
        // link.click();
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
      {innerWidth && <MobileMenu /> }

      {!innerWidth ?
        <div className='minidrawer_div'>
          <div className='list-element-parent'>
            <div className='list-element' onClick={() => navigate('/dashboard')}>
                <img src={Home_Blue} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_blue' />
                <img src={Home_Black} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_black' />
                <p className='list-element-text'>Overview</p>
            </div>
            <div className='list-element' onClick={() => navigate('/dashboard/analytics')}>
                <img src={Analytics_Dark} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_blue' />
                <img src={Analytics_Light} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_black' />
                <p className='list-element-text'>Analytics</p>
            </div>
            <div className='list-element' onClick={() => navigate('/dashboard/reports')}>
                <img src={Reports_Blue} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_blue' />
                <img src={Reports_Black} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_black' />
                <p className='list-element-text'>Reports</p>
            </div>
            {datacred[0].access!='Operator' && <div className='list-element' onClick={() => navigate('/dashboard/configure')}>
                <img src={Configure_Dark} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_blue' />
                <img src={Configure_Light} alt='home' style={{width:'24px',height:'24px'}} className='icon_light_black' />
                <p className='list-element-text'>Configure</p>
            </div>}
            <div className='list-element' onClick={() => navigate('/dashboard/search')}>
                <SearchIcon style={{width:'24px',height:'24px'}} className='icon_light_blue'/>
                <SearchIcon style={{width:'24px',height:'24px'}} className='icon_light_black'/>
                <p className='list-element-text'>Search</p>
            </div>
          </div>
          <div className='list-element-1' onClick={logout}>
              <LogoutIcon style={{color:'#FF5630'}}/>
              <p>Sign Out</p>
          </div>
        </div> 
        : 
        <></>
      }

      <Outlet />
    </>
  )
}

export default MiniDrawer
