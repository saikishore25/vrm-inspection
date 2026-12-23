import React, {useEffect, useState} from 'react'
import './Dashboard.css'
import axios from 'axios';
import RefreshIcon from '@mui/icons-material/Refresh';
import LoadSpinner from '../../components/LoadSpinner/LoadSpinner';
import {Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Typography, Button} from '@mui/material';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import tick from '../../images/tick.png';
import X from '../../images/X.png';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SettingsIcon from '@mui/icons-material/Settings';
import classLabels from '../../utils/class_labels.json';
import { useApp } from '../../contexts/AppContext';
import { message } from 'antd';

const Dashboard = ()=>{

    const { IP_ADDRESS } = useApp();
    const [loader, setLoader] = useState(false);
    const [dashboardAlert, setDashboardAlert] = useState(false);
    const initialDate = localStorage.getItem("dashboardDate") || new Date().toISOString().slice(0,10);
    const [dashboardDate, setDashboardDate] = useState(initialDate);
    const [shift, setShift] = useState(0);
    const [data, setData] = useState([
        [{ ok: 0, ng: 0 }],
        [],
        []
    ]);

    const getTime = (datetimeString) => {   

        if (!datetimeString) return "--:--:--";
        const dt = new Date(datetimeString);
        return dt.toLocaleTimeString("en-GB"); 
    };

    const getDate = (date) => {
        if (!date) return "--";
        const dt = new Date(date);
        dt.setHours(dt.getHours() + 5);
        dt.setMinutes(dt.getMinutes() + 30);
        return dt.toISOString().slice(0,10).split("-").reverse().join("-");
    };

    const getData = async () => {
        setLoader(true);
        try{
            const res = await axios.get(`${IP_ADDRESS}/api/home/get-dashboard-data/${dashboardDate}/${shift}`);
            setData(res.data);
        } 
        
        catch (err) {
            console.error("Dashboard fetch error:", err);
        } 
        
        finally {
            setTimeout(() => setLoader(false), 400);
        }
    };

    useEffect(() => {
        localStorage.setItem("dashboardDate", dashboardDate);
        getData();
    }, [dashboardDate, shift]);

    const handleDashboardDate = (e) => {
        if(!e.target.value){
            setDashboardAlert(true);
            return;
        }
        setDashboardDate(e.target.value);
        localStorage.setItem("dashboardDate", e.target.value);
    };

    const handlePreviousDate = () => {
        const prev = new Date(dashboardDate);
        prev.setDate(prev.getDate() - 1);
        const formatted = prev.toISOString().slice(0,10);
        setDashboardDate(formatted);
        localStorage.setItem("dashboardDate", formatted);
    };

    const handleNextDate = () => {
        const next = new Date(dashboardDate);
        next.setDate(next.getDate() + 1);
        const formatted = next.toISOString().slice(0,10);
        setDashboardDate(formatted);
        localStorage.setItem("dashboardDate", formatted);
    };

    const handleClick = (inspection_id) => {
        window.open(`/inspection/${inspection_id}`, "_blank");
    };

    // console.log("Dashboard Data:", data);

    return (

        <>
            <div className='dashboard_main'>

                <div className='dashboard_content_1'>
                    
                    <div className='title_date'>
                        <div className='title-icon-overview' style={{marginTop:'39px'}}>
                        <p className='dashboard_overview_head'>Overview</p>
                        </div>

                        <div className='dashboard_date_filter' style={{marginTop:'30px'}}>
                        <Tooltip title='Previous Date'>
                            <KeyboardArrowLeftIcon
                                style={{color:'#3B4453',width:'18px',height:'18px',cursor:'pointer'}}
                                onClick={handlePreviousDate}
                            />
                        </Tooltip>

                        <input
                            type='date'
                            max={new Date().toISOString().slice(0,10)}
                            className='dashboard_date'
                            value={dashboardDate}
                            onChange={handleDashboardDate}
                        />

                        {dashboardDate === new Date().toISOString().slice(0,10)
                            ? <KeyboardArrowRightIcon style={{width:'18px',height:'18px',opacity:0.2,cursor:'not-allowed'}} />
                            : <Tooltip title='Next Date'>
                                <KeyboardArrowRightIcon
                                    style={{color:'#3B4453',width:'18px',height:'18px',cursor:'pointer'}}
                                    onClick={handleNextDate}
                                />
                            </Tooltip>
                        }

                        <Tooltip title='Reload'>
                            <div className='refresh_data' onClick={() => { message.success("Data refreshed successfully"); getData()}}>
                                <RefreshIcon />
                            </div>
                        </Tooltip>
                    </div>
                </div>

                <div className='overview_shift'>
                    <div className={shift === 0 ? 'all' : 'overview_shift_wise'} onClick={() => setShift(0)}>All Shifts</div>
                    <div className={shift === 1 ? 'a' : 'overview_shift_wise'} onClick={() => setShift(1)}>Shift A</div>
                    <div className={shift === 2 ? 'b' : 'overview_shift_wise'} onClick={() => setShift(2)}>Shift B</div>
                </div>

                    <div className='content-box'>

                        <div className='content'>
                            <div className='icon_bg' style={{backgroundColor:'#ffeecc',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                <AccessTimeIcon style={{height:'36x', color:'#ffab00'}} />
                            </div>
                            <div className='overview_matter'>
                                <div className='overview_sub_matter'>
                                    <span style={{fontSize:'14px',color:'#707784'}}>Last Inspection Time</span>
                                    <p style={{color:'#101623',fontSize:'36px',fontWeight:'bold'}}>
                                        {data[2][0]?.datetime ? getTime(data[2][0].datetime) : "--:--:--"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className='content'>
                            <div className='icon_bg' style={{backgroundColor:'#DAE3F5',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                <SettingsIcon style={{height:'36x', color:'#395dab'}} />
                            </div>
                            <div className='overview_matter'>
                                <div className='overview_sub_matter'>
                                    <span style={{fontSize:'14px',color:'#707784'}}>Total Parts Inspected</span>
                                    <p style={{color:'#101623',fontSize:'36px',fontWeight:'bold'}}>
                                        {Number(data[0][0]?.ok || 0) + Number(data[0][0]?.ng || 0) + Number(data[0][0]?.fok || 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className='content'>
                            <div className='icon_bg' style={{backgroundColor:'#D7F0E5',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                <img src={tick} alt='tick' style={{width:'19px'}} />
                            </div>
                            <div className='overview_matter'>
                                <div className='overview_sub_matter'>
                                    <span style={{fontSize:'14px',color:'#707784'}}>OK Inspections</span>
                                    <p style={{color:'#101623',fontSize:'36px',fontWeight:'bold'}}>
                                        {Number(data[0][0]?.ok || 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className='content'>
                            <div className='icon_bg' style={{backgroundColor:'#FFDDD6',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                <img src={X} alt='x' style={{width:'19px'}} />
                            </div>
                            <div className='overview_matter'>
                                <div className='overview_sub_matter'>
                                    <span style={{fontSize:'14px',color:'#707784'}}>NG Inspections</span>
                                    <p style={{color:'#101623',fontSize:'36px',fontWeight:'bold'}}>
                                        {Number(data[0][0]?.ng || 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className='content'>
                            <div className='icon_bg' style={{backgroundColor:'#ffdfa9',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                <svg width="24" height="28" viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 6L9 17L4 12"
                                        stroke="#ff9500"
                                        stroke-width="3"
                                        fill="none"/>
                                </svg>

                            </div>
                            <div className='overview_matter'>
                                <div className='overview_sub_matter'>
                                    <span style={{fontSize:'14px',color:'#707784'}}>FOK Inspections</span>
                                    <p style={{color:'#101623',fontSize:'36px',fontWeight:'bold'}}>
                                        {Number(data[0][0]?.fok || 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                    </div>

                </div>

                <div className='dashboard_content_1'>
                    <div className='overview' style={{minHeight:'450px'}}>
                        <div className='overview_head'>
                            <p className='overview_head_text'>Recent Inspections ({data[1]?.length})</p>
                        </div>

                        <div className='overview-table-container'>
                            <table className='table'>
                                <thead>
                                <tr>
                                    <th>INSPECTION ID</th>
                                    <th>PART ID</th>
                                    <th>DATE</th>
                                    <th>TIME</th>
                                    <th>SHIFT</th>
                                    <th>DETECTED ELEMENTS / TOTAL</th> {/* OK/TOTAL */}
                                    <th>STATUS</th>
                                    <th>ACTION</th>
                                </tr>
                                </thead>

                                {loader ? (
                                    <tbody>
                                        <tr>
                                            <td colSpan={8}>
                                                <div style={{ display: "flex", justifyContent: "center" }}>
                                                <LoadSpinner height="100%" />
                                                </div>
                                            </td>
                                        </tr>

                                    </tbody>
                                ) : data[1]?.length ? (
                                    <tbody>
                                        {data[1].map((row, idx) => {

                                            const missing = classLabels.reduce((sum, item) => {
                                                const total = row[`total_${item.key}`] || 0;
                                                const found = row[item.key] || 0;
                                                return sum + (total - found);
                                            }, 0);
                                            

                                            return (
                                                <tr key={idx} className="tr-light">
                                                    <td>{row.inspection_id}</td>
                                                    <td>{row.variant_id}</td>
                                                    <td>{getDate(row.datetime)}</td>
                                                    <td>{getTime(row.datetime)}</td>
                                                    <td>{row.shift === 1 ? "A" : row.shift === 2 ? "B" : "C"}</td>

                                                    <td>{row.total_parts - missing} / {row.total_parts}</td>

                                                    <td>
                                                        <div className={
                                                            row.result === 0 ? 'status_ng' :
                                                            row.result === 1 ? 'status_ok' :
                                                            row.result === 2 ? 'status_fok' : 'status_fng'
                                                        }>
                                                            <p className="status_text">
                                                                {row.result === 0 ? "NG" :
                                                                row.result === 1 ? "OK" :
                                                                row.result === 2 ? "FOK" : "FNG"}
                                                            </p>
                                                        </div>
                                                    </td>

                                                    <td
                                                        style={{color:'#395DAB', fontWeight:'600', cursor:'pointer'}}
                                                        onClick={() => handleClick(row.inspection_id)}
                                                    >
                                                        View Details
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                ) : (
                                    <tbody>
                                        <tr><td colSpan={8}><h2 style={{textAlign:'center'}}>No Data</h2></td></tr>
                                    </tbody>
                                )}

                            </table>
                        </div>
                    </div>
                </div>

            </div>


            <Dialog open={dashboardAlert} onClose={() => setDashboardAlert(false)}
                PaperProps={{ style: { background:'#ffffff' } }}
            >
                <DialogTitle sx={{color:'#FF5630',fontSize:'24px',fontWeight:'bold'}}>Note!!!</DialogTitle>
                <DialogContent>
                <Typography sx={{color:'#101623',fontSize:'20px'}}>
                    Date field can't be empty.
                </Typography>
                </DialogContent>
                <DialogActions>
                <Button onClick={() => setDashboardAlert(false)}
                    variant='contained'
                    sx={{fontWeight:'bold',fontSize:'18px'}}
                >
                    OK
                </Button>
                </DialogActions>
            </Dialog>

        </>
    )
}

export default Dashboard;
