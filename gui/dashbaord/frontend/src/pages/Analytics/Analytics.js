import React,{useState,useEffect, useContext} from 'react'
import './Analytics.css'
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import 'react-circular-progressbar/dist/styles.css';
import DefectsChart from '../../components/Charts/DefectsChart';
import DailyInspectionChart from '../../components/Charts/DailyInspectionChart';
import X from '../../images/X.png';
import tick from '../../images/tick.png';
import DefectsChart_1 from '../../components/Charts/DefectsChart_1';
import SettingsIcon from '@mui/icons-material/Settings';
import axios from 'axios';
import LoadSpinner from '../../components/LoadSpinner/LoadSpinner';
import {buildDefaultDetection} from '../../utils/utilsFunctions';
import classLabels  from '../../utils/class_labels.json'
import { useApp } from '../../contexts/AppContext';
import DefectLabelsPieChart from '../../components/Charts/DefectsLabelsPieChart';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';


const Analytics = ()=>{
    
    const ITEMS_PER_PAGE = 5;
    const { RangePicker } = DatePicker;
    const {IP_ADDRESS} = useApp();
    const [loader, setLoader] = useState(false);
    const [data, setData] = useState([[buildDefaultDetection()],[],[],[]]);
    const [shift,setShift] = useState(0)
    const [defectPage, setDefectPage] = useState(0);
    const [okPage, setOkPage] = useState(0);
    const defectTotalPages = Math.max(1, Math.ceil((data[2]?.length || 0) / ITEMS_PER_PAGE));
    const okTotalPages = Math.max(1, Math.ceil((data[3]?.length || 0) / ITEMS_PER_PAGE));
    const safeDefectPage = Math.min(defectPage, defectTotalPages - 1);
    const safeOkPage = Math.min(okPage, okTotalPages - 1);
    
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

    const getData = async (shift = 0) => {
        try {
            setShift(shift); 

            const from = localStorage.analyticsfromDate;
            const to = localStorage.analyticstoDate;

            if (!from || !to) return; 

            const response = await axios.get(
            `${IP_ADDRESS}/api/analytics/get-analytics-data/${from}/${to}/${shift}`
            );

            setData(response.data);
        } 
        
        catch (err) {
            console.error("Error fetching analytics:", err);
        }
    };  

    const onRangeChange = (dates, dateStrings) => {
        if (dates) {
        //   console.log('From: ', dates[0], ', to: ', dates[1]);
        //   console.log('From: ', dateStrings[0], ', to: ', dateStrings[1]);
          localStorage.analyticsfromDate=dateStrings[0];
          localStorage.analyticstoDate=dateStrings[1];
          getData();
        } else {
          console.log('Clear');
        }
    };

    
    useEffect(() => {
        setDefectPage(0);
        setOkPage(0);
    }, [data]);
    
    useEffect(()=>{
        if(localStorage.analyticsfromDate==undefined && localStorage.analyticstoDate==undefined){
            localStorage.analyticsfromDate=new Date().toISOString().slice(0, 10);
            localStorage.analyticstoDate= new Date().toISOString().slice(0, 10);
        }
        getData()
    },[])
    
    // console.log("Analytics Data: ",data)

    return (

        <>

            <div>
                <div className='analytics_main'>
                    
                    <div className='analytics_second_main'>
                        <div className='analytics_title_filters'>
                            <p className='analytics_title_text'>Analytics</p>
                            <div className='analytics_filters'>
                            
                                <RangePicker presets={rangePresets} onChange={onRangeChange} className='analytics_models_dropdown' defaultValue={[dayjs(localStorage.analyticsfromDate || dayjs().format("YYYY-MM-DD")), dayjs(localStorage.analyticstoDate || dayjs().format("YYYY-MM-DD"))]} />
                            </div>
                        </div>

                        <div className='overview_shift' style={{marginTop:'23px'}}>
                            <div className={shift == 0 ? 'all' : 'overview_shift_wise'} onClick={()=>{setShift(0); getData(0)}}>All Shifts</div>
                            <div className={shift == 1 ? 'a' : 'overview_shift_wise'} onClick={()=>{setShift(1); getData(1)}}>Shift A</div>
                            <div className={shift == 2 ? 'b' : 'overview_shift_wise'} onClick={()=>{setShift(2); getData(2)}}>Shift B</div>
                            {/* <div className={shift == 3 ? 'b' : 'overview_shift_wise'} onClick={()=>{setShift(3); getData(3)}}>Shift C</div> */}
                        </div>


                        <div className='analytics_content_box'>
                            <div className='analytics_content'>
                                <div className='icon_bg' style={{backgroundColor:'#DAE3F5',display:'flex',alignItems:'center',justifyContent:'center'}}>
                                <SettingsIcon style={{height:'36x', color:'#395dab'}} />
                                </div>
                                <div className='analytics_matter'>
                                    <p className='analytics_matter_text_1'>Total Parts Inspected</p>
                                    <p className='analytics_matter_text_2'>
                                        {Number(data?.[0]?.[0]?.ok || 0) + Number(data?.[0]?.[0]?.ng || 0) + Number(data?.[0]?.[0]?.fok || 0)}
                                    </p>
                                </div>
                            </div>
                            <div className='analytics_content'>
                                <div className='analytics_icon_bg' style={{backgroundColor:'#d7f0e5',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                    <img src={tick} alt='vehicle'  />
                                </div>
                                <div className='analytics_matter'>
                                    <p className='analytics_matter_text_1'>OK Inspections</p>
                                    <p className='analytics_matter_text_2'>{data[0][0].ok?JSON.parse(data[0][0].ok):0}</p>
                                </div>
                            </div>
                            <div className='analytics_content'>
                                <div className='analytics_icon_bg' style={{backgroundColor:'#FFDDD6'}}>
                                    <img src={X} alt='vehicle'  />
                                </div>
                                <div className='analytics_matter'>
                                    <p className='analytics_matter_text_1'>NG Inspections</p>
                                    <p className='analytics_matter_text_2'>{data[0][0].ng?JSON.parse(data[0][0].ng):0}</p>
                                </div>
                            </div>

                            <div className='analytics_content'>
                                <div className='analytics_icon_bg' style={{backgroundColor:'#ffdfa9',display:'flex',justifyContent:'center',alignItems:'center'}}>
                                    <svg width="24" height="28" viewBox="0 0 24 24"
                                    xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 6L9 17L4 12"
                                        stroke="#ff9500"
                                        strokeWidth="3"
                                        fill="none"/>
                                </svg>

                                </div>
                                <div className='analytics_matter'>
                                    <p className='analytics_matter_text_1'>FOK Inspections</p>
                                    <p className='analytics_matter_text_2'>{data[0][0].fok?JSON.parse(data[0][0].fok):0}</p>
                                </div>
                            </div>
                        </div>


                        <div style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:'20px', marginTop:'20px'}}>

                                <div className='analytics_chart'>
                                    <div className='analytics_chart_head'>
                                        <div className='analytics_chart_head_empty_div'></div>
                                        <p className='analytics_chart_head_text'>Inspection Summary</p>
                                    </div>
                                    <div className='analytics_bar_chart_1'>
                                        <DefectsChart ok={data[0][0].ok?JSON.parse(data[0][0].ok):0} ng={data[0][0].ng?JSON.parse(data[0][0].ng):0} fok={data[0][0].fok?JSON.parse(data[0][0].fok):0}/>
                                    </div>
                                </div>

                                <div className='analytics_chart' >
                                    <div className='analytics_chart_head'>
                                        <div className='analytics_chart_head_empty_div'></div>
                                        <p className='analytics_chart_head_text'>Child Part Defect Distribution</p>
                                    </div>
                                    <div className='analytics_bar_chart_1'>
                                    <DefectsChart_1 defects={data[0][0]} />
                                    </div>
                                </div>

                                <div className='analytics_chart'>
                                    <div className='analytics_chart_head'>
                                        <div className='analytics_chart_head_empty_div'></div>
                                        <p className='analytics_chart_head_text'>Defect Distribution</p>
                                    </div>

                                    <div className='analytics_bar_chart_1'>
                                        {data && data[4] && data[4][0] ? (
                                        <DefectLabelsPieChart defects={data[4][0]} />
                                        ) : (
                                        <p>Loadingâ¦</p>
                                        )}
                                    </div>
                                </div>

                        </div>
                    
                        <div className='analytics_charts_1'>
                            <div className='analytics_chart_head'>
                                <div className='analytics_chart_head_empty_div'></div>
                                <p className='analytics_chart_head_text'>Daily Inspections</p>
                                </div>
                                <div className='analytics_charts_1_bar_chart'>
                                    <DailyInspectionChart data={data[1]}/>
                                </div>
                        
                        </div>

                    </div>

                    <div className='analytics_charts_4'>
                        <div className='analytics_chart_head'>
                            <div className='analytics_chart_head_empty_div'></div>
                                <p className='analytics_chart_head_text'>Defect Report: Defect Distribution / Part ID</p>
                            </div>
                            <div className='analytics_charts_1_bar_chart'>
                            <div className='overview-table-container' style={{marginTop:'32px', height:'490px', overflow:'scroll', position:'relative'}}>
                                <table className='table' style={{overflow:'scroll'}}>
                                    <thead style={{position:'sticky', top:'0px'}}>
                                        <tr>
                                        <th>PART ID</th>
                                        <th>NG COUNT</th>
                                        {
                                            classLabels.map((data, index) => {
                                            return (
                                                <th key={index}>{`MISSED ${data?.value?.toUpperCase()}/TOTAL ${data?.value?.toUpperCase()}`}</th>
                                            )
                                            })
                                        }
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
                                    ) : data[2]?.length ? (
                                        <>
                                        <tbody>
                                        {data[2]?.slice(safeDefectPage * ITEMS_PER_PAGE, (safeDefectPage + 1) * ITEMS_PER_PAGE).map((data, index) => {
                                            return (
                                                <tr key={index} className='tr-light'>
                                                <td>{data?.variant_id}</td>
                                                <td>{data?.ng}</td>
                                                {
                                                    classLabels.map((item, index) => {
                                                    return (
                                                        <td key={index}>{data?.[item?.key]}/{data?.[`total_${item?.key}`]}</td>
                                                    )
                                                    })
                                                }
                                                </tr>
                                            );
                                            })}
                                        </tbody>
                                        <tfoot >
                                            <tr>
                                                <td colSpan={classLabels.length + 2} style={{ padding: '8px' }} >
                                                    <div className='tfoot m-2'>

                                                        <p>Page {safeDefectPage + 1} of {defectTotalPages}</p>
                                                        <div className="paginated_right">

                                                            <ChevronLeftIcon
                                                            style={{ opacity: safeDefectPage === 0 ? 0.3 : 1, cursor: safeDefectPage === 0 ? "not-allowed" : "pointer" }}
                                                            onClick={() => safeDefectPage > 0 && setDefectPage(safeDefectPage - 1)}
                                                            />

                                                            {Array.from({ length: defectTotalPages }).map((_, index) => {

                                                                const startPage = Math.floor(safeDefectPage / ITEMS_PER_PAGE) * ITEMS_PER_PAGE;
                                                                const endPage = Math.min(startPage + ITEMS_PER_PAGE - 1, defectTotalPages - 1);

                                                                if (index >= startPage && index <= endPage) {
                                                                    return (
                                                                        <div
                                                                            key={index}
                                                                            className={index === safeDefectPage ? 'pagenum' : 'pagenum1'}
                                                                            onClick={() => setDefectPage(index)}
                                                                        >
                                                                            <p>{index + 1}</p>
                                                                        </div>
                                                                    );
                                                                }

                                                                return null;
                                                            })}


                                                            <ChevronRightIcon
                                                            style={{
                                                                opacity: safeDefectPage + 1 === defectTotalPages ? 0.3 : 1,
                                                                cursor: safeDefectPage + 1 === defectTotalPages ? "not-allowed" : "pointer"
                                                            }}
                                                            onClick={() => safeDefectPage + 1 < defectTotalPages && setDefectPage(safeDefectPage + 1)}
                                                            />

                                                            {/* GO TO PAGE */}
                                                            <span style={{ marginLeft: 12 }}>Go to</span>
                                                                <input
                                                                type="number"
                                                                min="1"
                                                                max={defectTotalPages}
                                                                className="input_pagination"
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter') {
                                                                    let val = parseInt(e.target.value);
                                                                    if (!val || val < 1) val = 1;
                                                                    if (val > defectTotalPages) val = defectTotalPages;
                                                                    setDefectPage(val - 1);
                                                                    e.target.value = '';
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

                    <div className='analytics_charts_1'>
                        <div className='analytics_chart_head'>
                            <div className='analytics_chart_head_empty_div'></div>
                                <p className='analytics_chart_head_text'>OK Report: OK Count / Part ID</p>
                            </div>
                            <div className='analytics_charts_1_bar_chart'>
                            <div className='overview-table-container' style={{marginTop:'32px', height:'710px', overflow:'scroll', position:'relative'}}>
                                <table className='table' style={{overflow:'scroll'}}>
                                    <thead style={{position:'sticky', top:'0px'}}>
                                        <tr>
                                        <th>PART ID</th>
                                        <th>OK COUNT</th>
                                        </tr>
                                    </thead>
                                    {loader ? (
                                        <tbody>
                                        <tr>
                                            <td align="center" colSpan={2}>
                                            <LoadSpinner height='100%' />
                                            </td>
                                        </tr>
                                        </tbody>
                                    ) : data[3]?.length ? (
                                        <>
                                        <tbody>
                                        {data[3]?.slice(safeOkPage * ITEMS_PER_PAGE, (safeOkPage + 1) * ITEMS_PER_PAGE).map((data, index) => {
                                            return (
                                                <tr key={index} className='tr-light'>
                                                <td>{data?.variant_id}</td>
                                                <td>{data?.ok}</td>
                                                </tr>
                                            );
                                            })}
                                        </tbody>
                                        <tfoot >
                                            <tr>
                                                <td colSpan={2} style={{ padding: '0px' }}>
                                                    <div className='tfoot m-2'>

                                                        <p>Page {safeOkPage + 1} of {okTotalPages}</p>
                                                        <div className="paginated_right">

                                                            <ChevronLeftIcon
                                                            style={{ opacity: safeOkPage === 0 ? 0.3 : 1, cursor: safeOkPage === 0 ? "not-allowed" : "pointer" }}
                                                            onClick={() => safeOkPage > 0 && setOkPage(safeOkPage - 1)}
                                                            />

                                                            {Array.from({ length: okTotalPages }).map((_, index) => {

                                                                const startPage = Math.floor(safeOkPage / ITEMS_PER_PAGE) * ITEMS_PER_PAGE;
                                                                const endPage = Math.min(startPage + ITEMS_PER_PAGE - 1, okTotalPages - 1);

                                                                if (index >= startPage && index <= endPage) {
                                                                    return (
                                                                        <div
                                                                            key={index}
                                                                            className={index === safeOkPage ? 'pagenum' : 'pagenum1'}
                                                                            onClick={() => setOkPage(index)}
                                                                        >
                                                                            <p>{index + 1}</p>
                                                                        </div>
                                                                    );
                                                                }

                                                                return null;
                                                            })}


                                                            <ChevronRightIcon
                                                            style={{
                                                                opacity: safeOkPage + 1 === okTotalPages ? 0.3 : 1,
                                                                cursor: safeOkPage + 1 === okTotalPages ? "not-allowed" : "pointer"
                                                            }}
                                                            onClick={() => safeOkPage + 1 < okTotalPages && setOkPage(safeOkPage + 1)}
                                                            />

                                                            {/* GO TO PAGE */}
                                                            <span style={{ marginLeft: 12 }}>Go to</span>
                                                            <input
                                                            type="number"
                                                            min="1"
                                                            max={okTotalPages}
                                                            className="input_pagination"
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                let val = parseInt(e.target.value);
                                                                if (!val || val < 1) val = 1;
                                                                if (val > okTotalPages) val = okTotalPages;
                                                                setOkPage(val - 1);
                                                                e.target.value = '';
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
                                        <tr>
                                            <td colSpan={2}>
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

export default Analytics;
