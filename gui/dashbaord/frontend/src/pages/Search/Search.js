import React,{useState, useContext, useEffect} from 'react'
import './Search.css'
import Appbar from '../../components/Navbar'
import LoadSpinner from '../../components/LoadSpinner/LoadSpinner';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Select } from 'antd';
import { useNavigate } from 'react-router-dom';
import 'jspdf-autotable'
import axios from 'axios';
import dayjs from 'dayjs';
import { DatePicker, message } from 'antd';
import classLabels from '../../utils/class_labels.json'
import { useApp } from '../../contexts/AppContext';
const { RangePicker } = DatePicker;

const OPTIONS = ['Shift A', 'Shift B'];
const OPTIONS_1 =['Both','OK', 'NG'];



const  Search = ()=>{

    const {IP_ADDRESS} = useApp();
    const [inspection_id, setInspection_id] = useState("");
    const [part_id, setPartId] = useState("");
    const [shift, setShift] = useState();
    const [status, setStatus] = useState();
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [data, setData]= useState([]);
    const [loader,setLoader] = useState(false);
    const [dateRange, setDateRange] = useState(null);
    const ITEMS_PER_PAGE = 5;

const [page, setPage] = useState(0);
const [goToPage, setGoToPage] = useState("");



    const getData = async () => {
        
        const isValid =
            shift !== undefined ||
            status !== undefined ||
            inspection_id !== "" ||
            part_id !== "" ||
            startDate !== "" ||
            endDate !== "";

        if (!isValid) {
            message.error("Please fill at least one field");
            return;
        }

        try {
            setLoader(true);

            const response = await axios.post(`${IP_ADDRESS}/api/search/get-search-data`, {
                inspection_id,
                part_id,
                shift,
                status,
                startDate,
                endDate,
            });

            setData(response.data);
        } 
        catch (error) {
            console.error(error);
            message.error("Something went wrong while fetching data");
        } 
        finally {
            setLoader(false);
        }
    };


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

    const onRangeChange = (dates, dateStrings) => {
        if (dates) {
            setDateRange(dates);
            setStartDate(dateStrings[0]);
            setEndDate(dateStrings[1]);
        } 
        else {
            setDateRange(null);
            setStartDate('');
            setEndDate('');
        }
    };

    const totalPages = Math.max(1, Math.ceil((data?.length || 0) / ITEMS_PER_PAGE));
const safePage = Math.min(page, totalPages - 1);

useEffect(() => {
  setPage(0);
}, [data]);

    const PAGE_WINDOW = 5;

const startPage = Math.floor(safePage / PAGE_WINDOW) * PAGE_WINDOW;
const endPage = Math.min(startPage + PAGE_WINDOW - 1, totalPages - 1);


    return (
        <>
            <div className='search_main'>

                <div>
                    
                    <div  className='search_head_content'>
                        <p className='search_head_text'>Search</p>
                        {/* <button className='reports_export' onClick={handlepdf} >
                        <p>Export</p>
                        <img src={Export} alt='export' style={{width:'16px',height:'16px'}}/>
                        </button> */}
                    </div>

                    <div className='mt-5' >
                        
                        <div className='overview' style={{marginBottom:'24px',minHeight:'300px'}}>
                    
                        <div className='overview_head ' style={{height:'max-content',display:'flex',flexWrap:'wrap',gap:'26px'}}>
                        
                            <div  className='search_head_div'>
                                <p className='serach_head_text_status'>Inspection ID:</p>
                                <input type='text' className='search_input' placeholder='Enter Inspection ID' value={inspection_id} onChange={(event)=>{setInspection_id(event.target.value)}}/> 
                            </div>

                            <div  className='search_head_div'>
                                <p className='serach_head_text_status'>Part ID:</p>
                                <input type='text' className='search_input' placeholder='Enter Part ID' value={part_id} onChange={(event)=>{setPartId(event.target.value)}} /> 
                            </div>

                            <div  className='search_head_div'>
                                <p className='serach_head_text_status'>Shift:</p>
                                <Select
                                    allowClear
                                    showSearch
                                    mode="single"
                                    placeholder="Search by Shift"
                                    style={{
                                    width: '252px',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    border: 'solid 1px #d3d6da',
                                    backgroundColor: '#fff',
                                    fontFamily: 'Inter',
                                    fontSize: '16px',
                                    fontWeight: 'normal',
                                    fontStretch: 'normal',
                                    fontStyle: 'normal',
                                    lineHeight: '1.38',
                                    letterSpacing: 'normal',
                                    textAlign: 'left',
                                    color: '#232b39',
                                    height:'40px'
                                    }}
                                    value={shift}
                                    onChange={(value)=> setShift(value)}
                                    options={OPTIONS.map((item) => ({
                                    value: item,
                                    label: item,
                                    }))}
                                    dropdownStyle={{ zIndex: 1300 }}
                                    notFoundContent={null}
                                />
                            </div>

                            <div  className='search_head_div'>
                                <p className='serach_head_text_status'>Status:</p>
                                <Select
                                    allowClear
                                    showSearch
                                    mode="single"
                                    placeholder="Search by Status"
                                    style={{
                                    width: '252px',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    border: 'solid 1px #d3d6da',
                                    backgroundColor: '#fff',
                                    fontFamily: 'Inter',
                                    fontSize: '16px',
                                    fontWeight: 'normal',
                                    fontStretch: 'normal',
                                    fontStyle: 'normal',
                                    lineHeight: '1.38',
                                    letterSpacing: 'normal',
                                    textAlign: 'left',
                                    color: '#232b39',
                                    margin:'0px',
                                    height:'40px'
                                    }}
                                    value={status}
                                    onChange={(value)=>setStatus(value)}
                                    dropdownStyle={{ zIndex: 1300 }}
                                    notFoundContent={null}
                                    options={OPTIONS_1.map((item) => ({
                                    value: item,
                                    label: item,
                                    }))}
                                />
                            </div>

                            <div  className='search_head_div'>
                                <p className='serach_head_text_status'>Date Range:</p>
                                <RangePicker
                                    presets={rangePresets}
                                    onChange={onRangeChange}
                                    value={dateRange}
                                    className='dashboard_date'
                                    style={{ background: '#f4f5f6' }}
                                />
                            </div>

                        </div>
                        

                        <div className='dashboard_date_filter' style={{marginTop:'24px',gap:'24px',display:'flex',justifyContent:'flex-end',alignItems:'center'}}>
                            <button
                                className='search_export'
                                onClick={() => {
                                    setInspection_id("");
                                    setPartId("");
                                    setStatus(undefined);
                                    setShift(undefined);
                                    setStartDate('');
                                    setEndDate('');
                                    setDateRange(null);
                                    setData([]);
                                }}
                                >
                                <p>Reset</p>
                            </button>

                            <button className='filter_results' onClick={()=>getData()} >
                                <p>Filter results</p>
                            </button>
                        </div>

                        <div className='overview-table-container' style={{marginTop:'32px'}} >
                            <table className='table' >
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
                                    <td align="center" colSpan={8}>
                                    <LoadSpinner height='100%' />
                                    </td>
                                </tr>
                                </tbody>
                            ) : data?.length ? (
                                <>
                                <tbody>
                                {data?.slice(safePage * ITEMS_PER_PAGE, (safePage + 1) * ITEMS_PER_PAGE).map((data, index) => {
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
                                        <td colSpan={8} style={{ padding: '10px' }}>
                                        <div className="tfoot">

                                            <p>Page {safePage + 1} of {totalPages}</p>

                                            <div className="paginated_right">

                                            {/* LEFT CHEVRON */}
                                            <ChevronLeftIcon
                                                style={{
                                                opacity: safePage === 0 ? 0.3 : 1,
                                                cursor: safePage === 0 ? "not-allowed" : "pointer"
                                                }}
                                                onClick={() => {
                                                if (safePage > 0) setPage(safePage - 1);
                                                }}
                                            />

                                            {/* PAGE NUMBERS */}
                                            {Array.from({ length: endPage - startPage + 1 }).map((_, index) => {
                                                const pageIndex = startPage + index;
                                                return (
                                                    <div
                                                    key={pageIndex}
                                                    className={pageIndex === safePage ? 'pagenum' : 'pagenum1'}
                                                    onClick={() => setPage(pageIndex)}
                                                    >
                                                    <p>{pageIndex + 1}</p>
                                                    </div>
                                                );
                                                })}


                                            {/* RIGHT CHEVRON */}
                                            <ChevronRightIcon
                                                style={{
                                                opacity: safePage + 1 === totalPages ? 0.3 : 1,
                                                cursor: safePage + 1 === totalPages ? "not-allowed" : "pointer"
                                                }}
                                                onClick={() => {
                                                if (safePage + 1 < totalPages) setPage(safePage + 1);
                                                }}
                                            />

                                            {/* GO TO PAGE */}
                                            <span style={{ marginLeft: 12 }}>Go to</span>

                                            <input
                                                type="number"
                                                min="1"
                                                max={totalPages}
                                                className="input_pagination"
                                                value={goToPage}
                                                onChange={(e) => setGoToPage(e.target.value)}
                                                onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    let val = parseInt(goToPage);
                                                    if (!val || val < 1) val = 1;
                                                    if (val > totalPages) val = totalPages;
                                                    setPage(val - 1);
                                                    setGoToPage("");
                                                }
                                                }}
                                            />

                                            <span>Page</span>

                                            </div>

                                        </div>
                                        </td>
                                    </tr>
                                </tfoot>
                                
                                </>
                            ) : (
                                <tbody>
                                <tr >
                                    <td colSpan={8} >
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

            </div>

        
        </>
    )
}

export default Search;