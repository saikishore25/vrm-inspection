import React,{useContext, useEffect, useState} from 'react'
import '../Dashboard/Dashboard.css';
import './Reports.css'
import Appbar from '../../components/Navbar';
import axios from 'axios';
import RefreshIcon from '@mui/icons-material/Refresh';
import LoadSpinner from '../../components/LoadSpinner/LoadSpinner';
import {Tooltip} from '@mui/material';
import {Dialog,DialogTitle,DialogContent,DialogActions} from '@mui/material';
import { Typography  } from '@mui/material';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import InputBase from '@mui/material/InputBase';
import IconButton from '@mui/material/IconButton';
import SearchIcon from '@mui/icons-material/Search';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import Export from '../../images/Export.svg';
import { useNavigate } from 'react-router-dom';
import {jsPDF} from 'jspdf';
import 'jspdf-autotable'
import { DatePicker, message } from 'antd';
import dayjs from 'dayjs';
import classLabels from '../../utils/class_labels.json'
import { useApp } from '../../contexts/AppContext';

const { RangePicker } = DatePicker;

const Reports=() =>{

    const {IP_ADDRESS, user} = useApp()
    const [loader,setLoader] = useState(false)
    const [dashboardALert,setDashboardAlert] = useState(false)
    const [reportsData, setReportsData] = useState([]);
    const [goToNumber,setGoToNumber] = useState('')
    const [shift,setShift] = useState(0)
    const [searchTerm, setSearchTerm] = useState('');
    const [defectPage, setDefectPage] = useState(localStorage.getItem('page') ? parseInt(localStorage.getItem('page')) : 0);
    const [dateRange, setDateRange] = useState(
        localStorage.reportsfromDate && localStorage.reportstoDate
        ? [dayjs(localStorage.reportsfromDate), dayjs(localStorage.reportstoDate)]
        : null
    );
    
    
    const refreshData = () => {
        getData();
        if (reportsData.length == 0) {
            return;
        }
        message.success("Data refreshed successfully");
    };
    
    
    function formatDate(date) {
        let day = date.getDate();
        let month = date.getMonth() + 1; 
        let year = date.getFullYear();
        let hours = date.getHours();
        let minutes = date.getMinutes();
        let seconds = date.getSeconds();
        
        day = day < 10 ? '0' + day : day;
        month = month < 10 ? '0' + month : month;
        hours = hours < 10 ? '0' + hours : hours;
        minutes = minutes < 10 ? '0' + minutes : minutes;
        seconds = seconds < 10 ? '0' + seconds : seconds;
        
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    }
    
    const handlepdf = () => {
        
        if(!reportsData || reportsData.length==0){
            message.error("No data available to export");
            return;
        }
        
        var ok_count=0;
        var ng_count=0;
        var fok_count=0;
        
        filteredData.map(item=>{
            if(item.result==1){
                ok_count=ok_count+1;
            }else if(item.result==0){
            ng_count=ng_count+1;
            }
            else{
                fok_count=fok_count+1;
            }
            
        })
    
        const doc = new jsPDF();
        doc.addImage('/vrm_logo.jpg', 'JPEG', 10, 12, 20, 10);
        // Add header text
        doc.setFontSize(15);
        doc.setTextColor("#000000");
        doc.setFillColor("#040b2e");
        doc.text("VRM METAZINE PARTS INSPECTION",110, 20, { align: 'center' });
        
        doc.setDrawColor(0);
        doc.setLineWidth(0.2);
        doc.line(10, 30, 200, 30);
        doc.text("Inspection Result Summary",46, 38, { align: 'center' });
        
        // Add date, time
        doc.setFontSize(14);
        doc.setTextColor("#000000");
        doc.setFillColor("#182047");
        doc.autoTable({
            body: [
                ['Created On: '+ formatDate(new Date()),`Created By: ${user?.firstname}`, 'From: ' + localStorage.reportsfromDate,'To: ' + localStorage.reportstoDate,  `Shift: ${ shift==1?'A': shift==2?'B':'A & B'}`],
            ],
            startY: 43,
        });
        
        doc.autoTable({
            head: [['Title Case', 'Total Count']],
            theme: 'grid',
            startY: 55,
            headStyles: { fillColor: [51, 122, 183] },
            columnStyles: {
                0: { columnWidth: 'wrap' }, // Allow the first column width to wrap the content
                1: { columnWidth: 'wrap' }, // Allow the second column width to wrap the content
            },
            bodyStyles: { align: 'center' },
            body: [
                ['Total Parts Inspected', ok_count+ng_count+fok_count],
                ['OK Inspections', ok_count],
                ['NG Inspections', ng_count],
                ['FOK Inspections', fok_count]
            ],
        });
        doc.autoTable({
            startY: 95,
            head: [['INSPECTION ID','PART ID','DATE', 'TIME', 'SHIFT', 'DETECTED ELEMENTS / TOTAL','STATUS']],
            body: filteredData.map(row => [row.inspection_id, row.variant_id, getDate(row?.datetime), getTime(row?.datetime), row?.shift==1?'A':row?.shift==2?'B':'C', `${classLabels.reduce(
                (sum, item) => sum + row?.[item.key],
                0
            )} / ${row?.total_parts}`, row?.result==1?'OK':row?.result==0?'NG':'FOK']),
            rowPageBreak: 'avoid',
            
        });
        
        doc.save(`${localStorage.reportsfromDate} - ${localStorage.reportstoDate} - ${ shift==1?'A': shift==2?'B':'A & B'}`);
    };


    const filteredData = reportsData?.filter((data) =>
        data?.inspection_id?.toLowerCase().includes(searchTerm?.toLowerCase()) || data?.variant_id?.toLowerCase().includes(searchTerm?.toLowerCase())
    );

    const pageValue = goToNumber ? parseInt(goToNumber) > Math.ceil(filteredData?.length / 5) ? Math.ceil(filteredData?.length / 5) - 1 : parseInt(goToNumber) < 1 ? 0 : parseInt(goToNumber)-1 : 0
    
    const handleDefectPageChange = (newPage) => {
        setDefectPage(newPage);
        localStorage.setItem('page',newPage)
    };

    const onRangeChange = (dates) => {
        if (!dates) {
            setDateRange(null);
            delete localStorage.reportsfromDate;
            delete localStorage.reportstoDate;
            return;
        }

        setDateRange(dates);
        localStorage.reportsfromDate = dates[0].format("YYYY-MM-DD");
        localStorage.reportstoDate = dates[1].format("YYYY-MM-DD");
    };



    const rangePresets = [
        {
            label: 'Today',
            value: [dayjs().subtract(0, 'day').startOf('day'), dayjs().subtract(0, 'day').endOf('day')],
        },
        {
            label: 'Yesterday',
            value: [dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')],
        },
        {
            label: 'Day Before Yesterday',
            value: [dayjs().subtract(2, 'day').startOf('day'), dayjs().subtract(2, 'day').endOf('day')],
        },
        {
            label: 'This Week',
            value: [dayjs().startOf('week'), dayjs()],
        },
        {
            label: 'This Month',
            value: [dayjs().startOf('month'), dayjs()],
        },
        {
            label: 'Last 6 Months',
            value: [dayjs().subtract(6, 'month').startOf('month'), dayjs()],
        },
    ];

      
    const getData = (shiftValue = shift) => {

        if (!dateRange || dateRange.length !== 2) {
            message.error("Please select date range");
            setReportsData([]);
            return;
        }

        const fromDate = dateRange[0].format("YYYY-MM-DD");
        const toDate = dateRange[1].format("YYYY-MM-DD");

        setLoader(true);

        axios
            .get(`${IP_ADDRESS}/api/reports/get-reports-data/${fromDate}/${toDate}/${shiftValue ?? 0}`)
            .then((res) => {
            setReportsData(res.data);
            setDefectPage(0);
            localStorage.setItem("page", 0);
            })
            .catch(() => {
            message.error("Something went wrong while fetching reports");
            })
            .finally(() => setLoader(false));
    };

    useEffect(() => {
        if (dateRange) {
            getData();
        }
    }, []);


    const getTime = (datetimeString) => {

        const datetime = new Date(datetimeString);
        const hours = datetime.getHours();
        const minutes = datetime.getMinutes();
        const seconds = datetime.getSeconds();
        
        const formattedHours = hours < 10 ? `0${hours}` : hours;
        const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
        const formattedSeconds = seconds < 10 ? `0${seconds}` : seconds;
        
        const formattedTime = `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
        
        return formattedTime;
    };

    const getDate = (date) => {
        if (date == undefined) return;
        
        const currentDate = new Date(date);
        currentDate.setHours(currentDate.getHours() + 5);
        currentDate.setMinutes(currentDate.getMinutes() + 30);
    
        const formattedDate = currentDate.toISOString().slice(0, 10);
        const reversedDate = formattedDate.split('-').reverse().join('-');
    
        return reversedDate;
    };

    const handleClick = (inspection_id) => {
        const url = `/inspection/${inspection_id}`;
        window.open(url, '_blank');
    };


    // console.log("Reports Data: ", reportsData)

    return (
        <>
            <div className='dashboard_main' >
                <div className='dashboard_content_1'>
                <div className='title_date'>
                    <div className='title-icon-overview' style={{marginTop:'39px'}}>
                    <p className='dashboard_overview_head'>Reports</p>
                    </div>
                </div>
                <div className='overview_shift'>
                    <div className={shift == 0 ? 'all' : 'overview_shift_wise'} onClick={()=>{setShift(0); getData(0)}}>All Shifts</div>
                            <div className={shift == 1 ? 'a' : 'overview_shift_wise'} onClick={()=>{setShift(1); getData(1)}}>Shift A</div>
                            <div className={shift == 2 ? 'b' : 'overview_shift_wise'} onClick={()=>{setShift(2); getData(2)}}>Shift B</div>
                            {/* <div className={shift == 3 ? 'b' : 'overview_shift_wise'} onClick={()=>{setShift(3); getData(3)}}>Shift C</div> */}
                    </div>
                </div>


                <div className='dashboard_content_1' style={{marginTop:'24px'}}>
                    <div className='overview'>
                        <div className='overview_head responsive_reports_head' style={{height:'40px'}}>
                        {/* search bar (mui) */}
                        <Paper
                        component="form"
                        sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: 356,backgroundColor:'#f4f5f6',boxShadow:'none',height:40 }} className='reposnsive_search_bar'
                        >
                            <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
                            <SearchIcon />
                            </IconButton>
                            <InputBase
                            sx={{ ml: 1, flex: 1 }}
                            placeholder="Search by INSPECTION ID or PART ID"
                            inputProps={{ 'aria-label': 'Search by PART ID' }}
                            onChange={(e) =>{ setSearchTerm(e.target.value); setDefectPage(0);}}
                            value={searchTerm}
                            />  
                        </Paper>

                        <div className='dashboard_date_filter' style={{margin:'0px',gap:'12px'}}>
                            <button className='reports_export' onClick={handlepdf} >
                            <p>Export</p>
                            <img src={Export} alt='export' style={{width:'16px',height:'16px'}}/>
                            </button>
                            
                            {/* <input type='date' max={new Date().toISOString().slice(0, 10)} className='dashboard_date' value={dashboardDate} onChange={handleDashboardDate} style={{background:'#f4f5f6'}} /> */}
                            
                        <RangePicker
                            presets={rangePresets}
                            value={dateRange}
                            onChange={onRangeChange}
                            className="dashboard_date"
                            style={{ background: "#f4f5f6" }}
                            />

                            <button className='generate_button' onClick={()=>getData()}>Generate</button>

                            <Tooltip title='Reload'>
                            <div className='refresh_data' onClick={refreshData} style={{background:'#f4f5f6'}}><RefreshIcon /></div>
                            </Tooltip>
                        </div>
                        </div>
                        <div className='overview-table-container' style={{marginTop:'32px'}}>
                        <table className='table'>
                            <thead>
                            <tr>
                                <th>INSPECTION ID</th>
                                <th>PART ID</th>
                                <th>DATE</th>
                                <th>TIME</th>
                                <th>SHIFT</th>
                                <th>DETECTED ELEMENTS / TOTAL</th>
                                <th>STATUS</th>
                                <th>ACTION</th>
                            </tr>
                            </thead>
                            {loader ? (
                            <tbody>
                                <tr>
                                <td align="center" colSpan={9}>
                                    <LoadSpinner height='100%' />
                                </td>
                                </tr>
                            </tbody>
                            ) : filteredData?.length ? (
                            <>
                                <tbody>
                                {filteredData?.slice(defectPage * 5, (defectPage + 1) * 5).map((data, index) => {

                                    const detected = classLabels.reduce((sum, item) => {
                                        const total = data[`total_${item.key}`] || 0;
                                        const found = data[item.key] || 0;
                                        return sum + (total - found);
                                    }, 0);
                                    return (
                                    <tr key={index} className='tr-light'>
                                        <td>{data?.inspection_id}</td>
                                        <td>{data?.variant_id}</td>
                                        <td>{getDate(data?.datetime)}</td>
                                        <td>{getTime(data?.datetime)}</td>
                                        <td>{data?.shift==1?'A':data?.shift==2?'B':'C'}</td>
                                        <td>{data?.total_parts - detected}/ {data?.total_parts}</td>

                                            {/* Status */}
                                            <td>
                                                <div className={
                                                data?.result === 0 ? 'status_ng' :
                                                data?.result === 1 ? 'status_ok' :
                                                data?.result === 2 ? 'status_fok' :
                                                'status_fng'
                                                }>
                                                <p className="status_text">
                                                    {data?.result === 0 ? 'NG' :
                                                    data?.result === 1 ? 'OK' :
                                                    data?.result === 2 ? 'FOK' : 'FNG'}
                                                </p>
                                                </div>
                                            </td>
                                        <td style={{color:'#395DAB',fontWeight:'600',cursor:'pointer'}} onClick={() => handleClick(data?.inspection_id)}>
                                        View Details
                                        </td>
                                    </tr>
                                    );
                                })}
                                </tbody>
                                <tfoot>
                                    <tr>

                                    <td colSpan={9} style={{padding:'0px'}}>
                                        <div className='tfoot m-2'>
                                            <p style={{fontSize:'14px',fontWeight:'500',lineHeight:'20px',letterSpacing:'1%',color:'#A0A8B0'}}>Page {defectPage + 1} of {Math.ceil(filteredData.length / 5)}</p>
                                            <div className='paginated_right'>
                                                {defectPage === 0 ? <ChevronLeftIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} /> : <ChevronLeftIcon onClick={() => handleDefectPageChange(defectPage - 1)} style={{ cursor: 'pointer',color:'#707784' }} />}
                                                {
                                                    Array.from({ length: Math.ceil(filteredData.length / 5) }).map((_, index) => {
                                                    // Calculate the start and end pages for the current group of 5 pages
                                                    const startPage = Math.floor(defectPage / 5) * 5; // Calculate the start page of the current group
                                                    const endPage = Math.min(startPage + 4, Math.ceil(filteredData.length / 5) - 1); // Calculate the end page of the current group
                                                    
                                                    // Render page numbers within the current group
                                                    if (index >= startPage && index <= endPage) {
                                                        return (
                                                        <div className={index === defectPage ? 'pagenum' : 'pagenum1'} key={index} onClick={() => handleDefectPageChange(index)}>
                                                            <p>{index + 1}</p>
                                                        </div>
                                                        );
                                                    }
                                                    // Render null for page numbers outside the current group
                                                    return null;
                                                })}
                                                {defectPage + 1 === Math.ceil(filteredData.length / 5) ? <ChevronRightIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} /> : <ChevronRightIcon onClick={() => handleDefectPageChange(defectPage + 1)} style={{ cursor: 'pointer',color:'#707784' }} />}
                                                <p className='input_pagination_text'>Go to</p>
                                                <form onSubmit={(event)=>{event.preventDefault(); setDefectPage(pageValue); localStorage.setItem('page',pageValue)}} >
                                                <input type='number' className='input_pagination' value={goToNumber} onChange={(event)=> setGoToNumber(event.target.value)} />
                                                </form>
                                                <p className='input_pagination_text'>Page</p>
                                            </div>
                                        </div>
                                    </td>

                                    </tr>
                                </tfoot>
                            </>
                            ) : (
                            <tbody>
                                <tr>
                                <td colSpan={9}>
                                    <h2 style={{textAlign:'center'}}>No Data</h2>
                                </td>
                                </tr>
                            </tbody>
                            )}
                        </table>
                        </div>
                    </div>
                </div>

            </div> 

            <Dialog open={dashboardALert} onClose={() => setDashboardAlert(false)}  
                PaperProps={{
                style: {
                background:  '#ffffff' 
                },
            }}>
                <DialogTitle sx={{color:'#FF5630',fontSize:'24px',fontWeight:'bold'}}>Note!!!</DialogTitle>
                <DialogContent>
                <Typography sx={{color:'#101623',fontSize:'20px'}}>Date field can't be empty.</Typography>
                </DialogContent>
                <DialogActions>
                <Button onClick={() => setDashboardAlert(false)} color="primary" sx={{fontWeight:'bold',fontSize:'18px'}} variant='contained'>
                    OK
                </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

export default Reports;