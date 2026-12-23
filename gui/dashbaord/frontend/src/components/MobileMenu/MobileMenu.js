import React from 'react'
import './MobileMenu.css'
import HomeIcon from '@mui/icons-material/Home';
import InsightsIcon from '@mui/icons-material/Insights';
import SummarizeIcon from '@mui/icons-material/Summarize';
import {useNavigate} from 'react-router-dom';
import {Tooltip} from '@mui/material';
import Home_Blue from '../../images/home-blue.svg';
import Home_Black from '../../images/home-black.svg';
import Reports_Blue from '../../images/reports-blue.svg';
import Reports_Black from '../../images/reports-black.svg';
import Configure_Dark from '../../images/Configure_Dark.svg';
import Configure_Light from '../../images/Configure_Light.svg';
import Analytics_Dark from '../../images/Analytics_Dark.svg';
import Analytics_Light from '../../images/Analytics_Light.svg';
import SearchIcon from '@mui/icons-material/Search';


export default function MobileMenu() {
    const navigate = useNavigate();

  return (
      <div className='menu_container'>
        <Tooltip title="Dashboard" className='menu_container_item' onClick={() => navigate('/dashboard')}>
            <img src={Home_Blue} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_blue_1' />
            <img src={Home_Black} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_black_1' />
            <p className='menu_container_text'>Overview</p>
        </Tooltip>
        <Tooltip title="Analytics" className='menu_container_item' onClick={() => navigate('/dashboard/analytics')}>
            <img src={Analytics_Dark} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_blue_1' />
            <img src={Analytics_Light} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_black_1' />
            <p className='menu_container_text'>Analytics</p>
        </Tooltip>
        <Tooltip title="Reports" className='menu_container_item' onClick={() => navigate('/dashboard/reports')}>
            <img src={Reports_Blue} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_blue_1' />
            <img src={Reports_Black} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_black_1' />
            <p className='menu_container_text'>Reports</p>
        </Tooltip>
        <Tooltip title="Configure" className='menu_container_item' onClick={() => navigate('/dashboard/configure')} >
            <img src={Configure_Dark} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_blue_1' />
            <img src={Configure_Light} alt='home' style={{width:'18px',height:'18px'}} className='icon_light_black_1' />
            <p className='menu_container_text'>Configure</p>
        </Tooltip>
        <Tooltip title="Search" className='menu_container_item' onClick={() => navigate('/dashboard/search')} >
            <SearchIcon style={{width:'24px',height:'24px'}} className='icon_light_blue_1'/>
            <SearchIcon style={{width:'24px',height:'24px'}} className='icon_light_black_1'/>
            <p className='menu_container_text'>Search</p>
        </Tooltip>
      </div>
  )
}
