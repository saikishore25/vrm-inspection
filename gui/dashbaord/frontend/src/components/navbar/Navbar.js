import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import './Navbar.css';
import hypervise_logo from '../../images/hypervise-blue.png'
import {getFormattedDateTime} from '../../utils/utilsFunctions.js';
import vrm_logo from '../../images/vrm-caption-logo.png';

export default function Navbar({handleFunc,source}) {
  const [dateTime, setDateTime] = useState(getFormattedDateTime());
  const navigate = useNavigate();
  useEffect(() => {
    const interval = setInterval(() => {
      setDateTime(getFormattedDateTime());
    }, 1000); 

    return () => clearInterval(interval); 
  }, []);

  return (
    <div className='navbar_main'>
        <img className="navbar_main_left_img" src={hypervise_logo} alt='Hypervise' onClick={()=>{source === "Inspection" ? handleFunc() : navigate('/')}} style={{cursor:'pointer'}}/>
        <div className="navbar_main_head_text">
          <p className="navbar_main_head_text_title">VRM METAZINE PARTS INSPECTION</p>
          <p className="navbar_main_head_text_time">{dateTime}</p>
        </div>
        <img src={vrm_logo} className="navbar_main_right_img"  alt='vrmlogo'/>
    </div>
  )
}