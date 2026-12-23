import React,{useState, useRef, useEffect} from 'react'
import './Configure.css'
import LoadSpinner from '../../components/LoadSpinner/LoadSpinner';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {Dialog,DialogTitle,DialogContent,DialogActions} from '@mui/material';
import Cross1 from '../../images/Cross1.svg';
import Edit from '../../images/Pencil.svg';
import DangerousIcon from '@mui/icons-material/Dangerous';
import axios from 'axios';
import { message } from 'antd';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import SearchIcon from '@mui/icons-material/Search';
import InputBase from '@mui/material/InputBase';
import classLabels from '../../utils/class_labels.json'
import extraLabels from '../../utils/extra_labels.json'
import { useApp } from '../../contexts/AppContext';
import EditShiftDialog from '../../components/EditShiftDialog';
import EditCameraSerialDialog from '../../components/EditCameraSerialDialog';
// import dummy from '../../images/dummy.jpg';

const Configure = ()=>{

    const {IP_ADDRESS, user} = useApp();
    const PAGE_SIZE = 5;
    const [searchTerm, setSearchTerm] = useState('');
    const [dialog,setDialog] = useState(false)
    const [loader,setLoader] = useState(false)
    const [modelPage, setModelPage] = useState(localStorage.getItem('modelPage') ? parseInt(localStorage.getItem('modelPage')) : 0);
    const [modelGoTo, setModelGoTo] = useState("");
    const [logPage, setLogPage] = useState(localStorage.getItem('logPage') ? parseInt(localStorage.getItem('logPage')) : 0);
    const [logGoTo, setLogGoTo] = useState("");
    const [masterCopyList, setMasterCopyList] = useState([]);
    const [modelNumber,setModelNumber] = useState('')
    const [contentType,setContentType] = useState('Model')
    const [shiftDialog,setShiftDialog] = useState(false)
    const [cameraSerialNumber, setCameraSerialNumber] = useState(false);
    const [annotationDialog, setAnnotationDialog] = useState(false);
    const [select_view, setSelectView]= useState(false);
    const [shiftData, setShiftData] = useState([]);
    const [modelDescription,setModelDescription] = useState('')
    const [partInputs, setPartInputs] = useState([{ position: '', part: '' }]);
    const [originalShiftData, setOriginalShiftData] = useState([]);
    const [activityLogs, setActivityLogs] = useState([]);
    const [originalSerialNumber, setOriginalSerialNumber] = useState(null);

    
    const [serialNumber, setSerialNumber] = useState({
        camera_1: '',
        camera_2: '',
        camera_3: '',
        camera_4: '',
        camera_5: '',
        camera_6: '',
        camera_7: '',
        camera_8: '',
        camera_9: ''
    })
    
    const handleModelPageChange = (page) => {
        setModelPage(page);
        localStorage.setItem("modelPage", page);
    };

    const handleLogPageChange = (page) => {
        setLogPage(page);
        localStorage.setItem("logPage", page);
    };

    const getShifts = async () => {

        try {
            const response = await axios.get(`${IP_ADDRESS}/api/config/get_shift_details`);
            
            setOriginalShiftData(JSON.parse(JSON.stringify(response.data)));
            setShiftData(response?.data);
        } 
        
        catch(err){
            console.log(err);
        }
    };

    const isShiftUpdated = () => {
        return shiftData.some((shift, index) =>
            shift.from_time !== originalShiftData[index]?.from_time ||
            shift.to_time !== originalShiftData[index]?.to_time
        );
    };

    const updateShift = async () => {

        if (!isShiftUpdated()) {
            message.info("No changes detected. Shift timings remain the same.");
            return;
        }

        try {
            await axios.post(`${IP_ADDRESS}/api/config/update_shift_timing`, {
            shift1_from_time: shiftData[0]?.from_time,
            shift1_to_time:   shiftData[0]?.to_time,
            shift2_from_time: shiftData[1]?.from_time,
            shift2_to_time:   shiftData[1]?.to_time,
            });

            message.success("Shift timings updated successfully");
            setOriginalShiftData(JSON.parse(JSON.stringify(shiftData))); 

            await axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                user: user.firstname,
                activity_type: "Shift Timings",
                description: `Shift timings updated to Shift A: ${shiftData[0]?.from_time} - ${shiftData[0]?.to_time}, Shift B: ${shiftData[1]?.from_time} - ${shiftData[1]?.to_time}`,
                action: "Updated Shift Timings"
            })
            await getActivityLogs();


        } catch (err) {
            console.log(err);
            message.error("Failed to update shift timings");
        }
    };



    const getCameraSerialNumber = async () => {
        try {
            const res = await axios.get(`${IP_ADDRESS}/api/config/get_cameraname_list`);

            const camera_1 = res?.data[0]?.camera_name;
            const camera_2 = res?.data[1]?.camera_name;
            const camera_3 = res?.data[2]?.camera_name;
            const camera_4 = res?.data[3]?.camera_name;
            const camera_5 = res?.data[4]?.camera_name;
            const camera_6 = res?.data[5]?.camera_name;
            const camera_7 = res?.data[6]?.camera_name;
            const camera_8 = res?.data[7]?.camera_name;
            const camera_9 = res?.data[8]?.camera_name;

             const data = {
                camera_1: res?.data[0]?.camera_name || "",
                camera_2: res?.data[1]?.camera_name || "",
                camera_3: res?.data[2]?.camera_name || "",
                camera_4: res?.data[3]?.camera_name || "",
                camera_5: res?.data[4]?.camera_name || "",
                camera_6: res?.data[5]?.camera_name || "",
                camera_7: res?.data[6]?.camera_name || "",
                camera_8: res?.data[7]?.camera_name || "",
                camera_9: res?.data[8]?.camera_name || ""
            };

            setSerialNumber(data);
            setOriginalSerialNumber(JSON.parse(JSON.stringify(data))); 

        } 
        
        catch (err) {
            console.log(err);
        }
    };

    const isCameraSerialChanged = () => {
        return Object.keys(serialNumber).some(
            key => serialNumber[key] !== originalSerialNumber?.[key]
        );
    };
    const getUpdatedCameraSerials = () => {
        const changes = [];

        Object.keys(serialNumber).forEach((key) => {
            const oldValue = originalSerialNumber?.[key];
            const newValue = serialNumber[key];

            if (oldValue !== newValue) {
            changes.push(
                `${key.replace('_', ' ').toUpperCase()}: ${oldValue || "-"}  ${newValue}`
            );
            }
        });

        return changes;
    };


    const updateCameraSerialNumber = async () => {

        if (!isCameraSerialChanged()) {
            message.info("No changes detected. Camera serial numbers remain the same.");
            setCameraSerialNumber(false);
            return;
        }

        const allFilled = Object.values(serialNumber).every(Boolean);
        if (!allFilled) {
            message.error("Please fill all the camera serial numbers inputs.");
            return;
        }

        try {
            await axios.post(`${IP_ADDRESS}/api/config/update_cameraname_list`, serialNumber);

            message.success("Camera list updated successfully.");
            setCameraSerialNumber(false);

            setOriginalSerialNumber(JSON.parse(JSON.stringify(serialNumber))); 

            const changes = getUpdatedCameraSerials();

            if (changes.length) {
                await axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                    user: user.firstname,
                    activity_type: "Camera Serial Numbers",
                    action: "Updated Camera Serial Numbers",
                    description: `Updated camera serial numbers: ${changes.join(", ")}`
                });
                await getActivityLogs();
            }

        } 
        
        catch (err) {
            console.log(err);
            message.error("Failed to update camera serial numbers");
        }
    };



    

    const getMasterCopyList = async () => {
        try{
            const res = await axios.get(`${IP_ADDRESS}/api/mastercopy/get_master_copy`);
            setMasterCopyList(res?.data);
        } 
        catch (err) {
            console.log(err);
        }
    };

    const filteredData = masterCopyList?.filter((data) =>
        data?.part_id.toString().toLowerCase().includes(searchTerm.toString().toLowerCase())
    );

    // console.log("mastercopylist", masterCopyList);
    // console.log("filteredData", filteredData);

    //////////////////////// DRAW BOX ////////////////////////////////////

    const containerRef = useRef(null);
    const imageRectRef = useRef(null);
    const [location, setlocation] = useState('')
    const [startPoint, setStartPoint] = useState({ x: 0, y: 0 });
    const [endPoint, setEndPoint] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const imageRef = useRef(null)
    const [imgX, setImgx] = useState(0);
    const [imgY, setImgY] = useState(0);
    const [imgWidth, setImageWidth] = useState(0)
    const [imgHeight, setImageHeight] = useState(0)
    const [delpartname,setDelpartname] = useState('')
    const [delclass,setDelclass] = useState('')
    const [dellocation,setDellocation] = useState('')
    const [zoom, setZoom] = useState(0) 
    const [imageMargin, setImageMargin] = useState([0,0])
    const [isDropdownFocused, setIsDropdownFocused] = useState(false);
    const [annotationDrop, setAnnotationDrop] = useState(false);
    const [selectedValue, setSelectedValue] = useState('');
    const [newboxes, setNewBoxes] = useState([]);
    const [annotatePart_id, setAnnotatePart_id] = useState('');
    const [annotateView, setAnnotateView] = useState('');
    const [annotatedBoxList, setAnnotatedBoxList] = useState([]);
    const [deletedBoxList, setDeletedBoxList] = useState([]);
    const [dbboxData, setDBboxData] = useState([])
    const [toleranceValue, setToleranceValue] = useState("");

    const DROPDOWN_HEIGHT = 120;
    const DROPDOWN_WIDTH = 180;
    const boxBottom = Math.min(startPoint.y, endPoint.y) * imgHeight + Math.abs(startPoint.y - endPoint.y) * imgHeight;
    
    
    const boxTop = Math.min(startPoint.y, endPoint.y) * imgHeight;
    const boxLeft = Math.min(startPoint.x, endPoint.x) * imgWidth;
    const scale = 1 + zoom / 100;

const scaledImgWidth = imgWidth * scale;
const scaledImgHeight = imgHeight * scale;

const scrollTop = containerRef.current?.scrollTop || 0;
const scrollLeft = containerRef.current?.scrollLeft || 0;
const boxTopPx = boxTop * scale;
const boxBottomPx = boxBottom * scale;
const boxLeftPx = boxLeft * scale;

let dropdownTop = boxBottomPx;
let dropdownLeft = boxLeftPx;

// Prevent bottom overflow
if (dropdownTop + DROPDOWN_HEIGHT > scaledImgHeight) {
  dropdownTop = boxTopPx - DROPDOWN_HEIGHT - 10;
}

// Prevent top overflow
if (dropdownTop < 0) {
  dropdownTop = 10;
}

// Prevent right overflow
if (dropdownLeft + DROPDOWN_WIDTH > scaledImgWidth) {
  dropdownLeft = scaledImgWidth - DROPDOWN_WIDTH - 10;
}

// Prevent left overflow
if (dropdownLeft < 0) {
  dropdownLeft = 10;
}
    const MIN_ZOOM = 0;
    const MAX_ZOOM = 200;
    const ZOOM_STEP = 10;

    const handleZoomIn = () => {
        setZoom(prev => Math.min(prev + ZOOM_STEP, MAX_ZOOM));
    };

    const handleZoomOut = () => {
        setZoom(prev => Math.max(prev - ZOOM_STEP, MIN_ZOOM));
    };

    const handleResetZoom = () => {
        setZoom(0);

        if (containerRef.current) {
            containerRef.current.scrollTop = 0;
            containerRef.current.scrollLeft = 0;
        }
    };

    

    // const containerHeight = containerRef.current?.clientHeight || imgHeight;
    // const containerWidth = containerRef.current?.clientWidth || imgWidth;

    // const dropdownTop =
    // boxBottom + DROPDOWN_HEIGHT > containerHeight
    //     ? boxTop - DROPDOWN_HEIGHT - 30
    //     : boxBottom;

    // const dropdownLeft =
    // boxLeft + DROPDOWN_WIDTH > containerWidth
    //     ? containerWidth - DROPDOWN_WIDTH - 8
    //     : boxLeft;

    const dropDownLabels = [...classLabels, ...extraLabels]
    // console.log("Dropdown Labels: ", dropDownLabels)

    const handleSelectChange = (event) => {

        setSelectedValue(event.target.value);
        setToleranceValue("");

    };

    
    const handleMouseDown = (e) => {
        const dropdownElement = e.target.closest('.annotation-dropdown');
        if (dropdownElement) {
            return;
        }
        const rect = imageRef.current.getBoundingClientRect();

        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        if (x < 0 || x > 1 || y < 0 || y > 1) return;

        if (annotationDrop) {
            setAnnotationDrop(false);
            setSelectedValue("");
            setToleranceValue("");
            setStartPoint({ x: 0, y: 0 });
            setEndPoint({ x: 0, y: 0 });
        }

        setStartPoint({ x, y });
        setEndPoint({ x, y });
        setIsDragging(true);
    };


    const handleMouseMove = (e) => {
        if (!isDragging) return;
    
        const rect = imageRef.current.getBoundingClientRect();

        let x = (e.clientX - rect.left) / rect.width;
        let y = (e.clientY - rect.top) / rect.height;

        x = Math.max(0, Math.min(1, x));
        y = Math.max(0, Math.min(1, y));


        setEndPoint({ x, y });
    };

    const handleMouseUp = (e) => {
        const dropdownElement = e.target.closest('.annotation-dropdown');
        if (dropdownElement) {
            return; 
        }
        if (!isDragging) return;

        setIsDragging(false);

        const rect = imageRef.current.getBoundingClientRect();

        let x = (e.clientX - rect.left) / rect.width;
        let y = (e.clientY - rect.top) / rect.height;

        x = Math.max(0, Math.min(1, x));
        y = Math.max(0, Math.min(1, y));

        const w = Math.abs(startPoint.x - x);
        const h = Math.abs(startPoint.y - y);

        if (w == 0 || h  ==0) {
            handleCleanup();
            return;
        }

        const cx = (startPoint.x + x) / 2;
        const cy = (startPoint.y + y) / 2;

        setlocation(`${cx} ${cy} ${w} ${h}`);
        setAnnotationDrop(true);
    };


    const getImageInfo = () => {
        if (imageRef.current) {
        const { left, top, width, height } = imageRef.current.getBoundingClientRect();
        setImgx(left);
        setImgY(top);
        setImageWidth(width);
        setImageHeight(height);
        }
    };
    
    const convertFloat = (value) =>{
        const stringValues = value;

        const stringValuesList = stringValues.split(" ");
        const floatValues = stringValuesList.map(value => parseFloat(value));
        return floatValues
    }

    const handleRemoveBox = async (location, classelement, box, tolerance) => {
        if(box=="old"){
            const deleteBox={
            location: location,
            class: classelement,
            tolerance
            }
            setDeletedBoxList([...deletedBoxList, deleteBox]);
        };
        const updatedBoxes = newboxes.filter(item => item.location !== location);
        setNewBoxes(updatedBoxes);
        
    }

    const getBoxElements = (view) =>{
        axios.get(`${IP_ADDRESS}/api/mastercopy/get_box_elements/${annotatePart_id}/${view}`).then((res)=>{
            setDBboxData(res?.data);
            res.data.forEach(element=>{
                const newBox={
                    box: "old",
                    location: element.location,
                    class: element.class,
                    tolerance: element.tolerance
                }
                setNewBoxes(prevBoxes => [...prevBoxes, newBox]);
            })
        })
    }
    
    const add_box_element = async () => {
        const newBoxes = newboxes.filter(el => el.box === "new");

        if (!newBoxes.length) return;

        await Promise.all(
            newBoxes.map(el =>
                axios.post(`${IP_ADDRESS}/api/mastercopy/add_box_element`, {
                    camera_name: annotateView,
                    part_id: annotatePart_id,
                    class: el.class,
                    location: el.location,
                    tolerance: el.tolerance
                })
            )
        );

        await Promise.all(
            newBoxes.map(el =>
                axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                    user: user.firstname,
                    activity_type: "Master Copy Bounding Boxes",
                    action: "Added Bounding Box",
                    description: `Added bounding box | Part ID: ${annotatePart_id} | View: ${annotateView} | Class: ${el.class} | Location: ${el.location}`
                })
            )
        );

        setNewBoxes([]);
    };



    const delete_box_element = async () => {
        if (!deletedBoxList.length) return;

        await Promise.all(
            deletedBoxList.map(el =>
                axios.post(`${IP_ADDRESS}/api/mastercopy/delete_box_element`, {
                    camera_name: annotateView,
                    part_id: annotatePart_id,
                    class: el.class,
                    location: el.location,
                    tolerance: el.tolerance
                })
            )
        );

        await Promise.all(
            deletedBoxList.map(el =>
                axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                    user: user.firstname,
                    activity_type: "Master Copy Bounding Boxes",
                    action: "Removed Bounding Box",
                    description: `Removed bounding box | Part ID: ${annotatePart_id} | View: ${annotateView} | Class: ${el.class} | Location: ${el.location}`
                })
            )
        );

        setDeletedBoxList([]);
    };

    const handleCleanup =()=>{

        setAnnotationDrop(false);
        setSelectedValue("");
        setToleranceValue("");
        setStartPoint({ x: 0, y: 0 });
        setEndPoint({ x: 0, y: 0 });
    }

    const getActivityLogs = async()=>{

        try{

            const res = await axios.get(`${IP_ADDRESS}/api/config/get-activity-logs`);
            setActivityLogs(res?.data);
            console.log("Activity Logs:", res?.data);
        }
        catch(err){
            console.log(err);
        }
    }

    useEffect(()=>{
        getShifts(); 
        getCameraSerialNumber();
        getMasterCopyList();
        getActivityLogs();
    },[])

    
    useEffect(() => {
        if (zoom === 0 && containerRef.current) {
            containerRef.current.scrollTop = 0;
            containerRef.current.scrollLeft = 0;
        }
    }, [zoom]);

    return (
        <>

            <div className='configure_main'>
                <div className='w-full m-10'>

                    <p className='configure_head_text'>Configure</p>

                    <div className='dashboard_content_1 reponsive_configure' style={{marginTop:'24px'}}>
                    
                        <div className='model_basic_info' style={{marginTop:'0px',width:'100%'}}>
                            <div className='model_basic_info_head'>
                                <div className='model_basic_info_head_text'>
                                <div className='model_basic_info_head_text_div'></div>
                                <p className='model_basic_info_head_text_para'>Current Shift Details</p>
                                </div>
                                <button className='model_basic_info_head_edit' onClick={() => setShiftDialog(true)}>
                                <img src={Edit} alt='edit' />
                                <p className='model_basic_info_head_edit_text'>Edit</p>
                                </button>
                            </div>
                            <div className='model_basic_info_content'>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>Shift A Timings</p>
                                <p className='model_basic_info_content_item_2'>{shiftData[0]?.from_time} - {shiftData[0]?.to_time}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>Shift B Timings</p>
                                <p className='model_basic_info_content_item_2'>{shiftData[1]?.from_time} - {shiftData[1]?.to_time}</p>
                                </div>
                            </div>
                        </div>

                        <div className='model_basic_info' style={{marginTop:'0px',width:'100%'}}>
                            <div className='model_basic_info_head'>
                                <div className='model_basic_info_head_text'>
                                <div className='model_basic_info_head_text_div'></div>
                                <p className='model_basic_info_head_text_para'>Camera Serial Number</p>
                                </div>
                                <button className='model_basic_info_head_edit' onClick={() => setCameraSerialNumber(true)}>
                                <img src={Edit} alt='edit' />
                                <p className='model_basic_info_head_edit_text'>Edit</p>
                                </button>
                            </div>
                            <div className='model_basic_info_content'>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 1</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_1 ? serialNumber.camera_1:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 2</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_2 ? serialNumber.camera_2:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 3</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_3 ? serialNumber.camera_3:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 4</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_4 ? serialNumber.camera_4:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 5</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_5 ? serialNumber.camera_5:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 6</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_6 ? serialNumber.camera_6:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 7</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_7 ? serialNumber.camera_7:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 8</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_8 ? serialNumber.camera_8:'-'}</p>
                                </div>
                                <div className='model_basic_info_content_item'>
                                <p className='model_basic_info_content_item_1'>CAMERA - 9</p>
                                <p className='model_basic_info_content_item_2'>{serialNumber.camera_9 ? serialNumber.camera_9:'-'}</p>
                                </div>
                            </div>
                        </div>

                        <div className='overview' style={{marginBottom:'24px'}}>
                        
                            <div className='model_parts_table_head'>
                                <div className='overview_head' style={{justifyContent:'flex-start'}}>

                                <div className='model_basic_info_head_text'>
                                <div className='model_basic_info_head_text_div'></div>
                                <p className='model_basic_info_head_text_para'>Model Details</p>
                                </div>

                                </div>
                                <p className='model_basic_info_head_text_para'>Total Part Variants: {masterCopyList.length}</p>
                            </div>

                            <div style={{marginTop:'10px'}}>
                                <Paper
                                component="form"
                                sx={{ p: '2px 4px', display: 'flex', alignItems: 'center', width: 356,backgroundColor:'#f4f5f6',boxShadow:'none',height:40 }} className='reposnsive_search_bar'
                                >
                                <IconButton type="button" sx={{ p: '10px' }} aria-label="search">
                                    <SearchIcon />
                                </IconButton>
                                <InputBase
                                    sx={{ ml: 1, flex: 1 }}
                                    placeholder="Search by PART ID"
                                    inputProps={{ 'aria-label': 'Search by PART ID' }}
                                    onChange={(e) =>{ setSearchTerm(e.target.value); setModelPage(0);localStorage.setItem("modelPage", 0);}}
                                    value={searchTerm}
                                />  
                                </Paper>
                            </div>

                            <div className='overview-table-container' style={{marginTop:'32px'}}>
                                <table className='table'>
                                <thead>
                                    <tr>
                                    <th>S NO</th>
                                    <th>PART ID</th>
                                    {
                                        classLabels?.map((data, index) => {
                                        return <th key={index}>{`${data?.value?.toUpperCase()} COUNT`}</th>
                                        })
                                    }
                                    <th>DEFECTS</th>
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
                                ) : filteredData?.length ? (
                                    <>
                                    <tbody>
                                        {filteredData?.slice(modelPage * PAGE_SIZE, (modelPage + 1) * PAGE_SIZE).map((data, index) => {
                                            
                                        return (
                                            <tr key={index} className='tr-light'>
                                                <td>{modelPage * PAGE_SIZE + index + 1}</td>
                                                <td className='configure_model_name'>{data?.part_id}</td>

                                                {classLabels?.map((item, idx) => (
                                                    <td key={idx}>{data?.[item?.key]}</td>
                                                ))}

                                                <td>
                                                    {data?.total_defects
                                                        ? Object.entries(
                                                                typeof data.total_defects === "string"
                                                                    ? JSON.parse(data.total_defects)
                                                                    : data.total_defects
                                                        ).map(([key, value]) => (
                                                                <div key={key}>{key}: {value}</div>
                                                        ))
                                                        : "-"
                                                    }
                                                </td>

                                                <td>
                                                    <button
                                                        className='model_basic_info_head_edit'
                                                        style={{ width: 'auto' }}
                                                        onClick={() => {
                                                            setSelectView(true);
                                                            setAnnotatePart_id(data?.part_id);
                                                        }}
                                                    >
                                                        <img src={Edit} alt='edit' />
                                                        <p className='model_basic_info_head_edit_text'>Add / Edit</p>
                                                    </button>
                                                </td>
                                            </tr>

                                        );
                                        })}
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td colSpan={12} style={{ padding: '0px' }}>
                                                <div className='tfoot m-2'>

                                                    <p style={{ fontSize: '14px', fontWeight: '500', lineHeight: '20px', letterSpacing: '1%', color: '#A0A8B0' }}>
                                                    Page {modelPage + 1} of {Math.ceil(filteredData.length / PAGE_SIZE)}
                                                    </p>

                                                    <div className='paginated_right'>

                                                    {modelPage === 0 
                                                        ? <ChevronLeftIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} />
                                                        : <ChevronLeftIcon 
                                                            onClick={() => handleModelPageChange(modelPage - 1)} 
                                                            style={{ cursor: 'pointer', color: '#707784' }} 
                                                        />
                                                    }

                                                    {Array.from({ length: Math.ceil(filteredData.length / PAGE_SIZE) }).map((_, index) => {
                                                        const startPage = Math.floor(modelPage / 5) * 5;
                                                        const endPage = Math.min(startPage + 4, Math.ceil(filteredData.length / PAGE_SIZE) - 1);

                                                        if (index >= startPage && index <= endPage) {
                                                        return (
                                                            <div 
                                                            key={index} 
                                                            className={index === modelPage ? 'pagenum' : 'pagenum1'} 
                                                            onClick={() => handleModelPageChange(index)}
                                                            >
                                                            <p>{index + 1}</p>
                                                            </div>
                                                        );
                                                        }
                                                        return null;
                                                    })}

                                                    {modelPage + 1 === Math.ceil(filteredData.length / PAGE_SIZE)
                                                        ? <ChevronRightIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} />
                                                        : <ChevronRightIcon 
                                                            onClick={() => handleModelPageChange(modelPage + 1)} 
                                                            style={{ cursor: 'pointer', color: '#707784' }} 
                                                        />
                                                    }

                                                    <p className='input_pagination_text'>Go to</p>

                                                    <form 
                                                        onSubmit={(event) => {
                                                        event.preventDefault();

                                                        const page = Math.max(
                                                            0,
                                                            Math.min(
                                                            Number(modelGoTo) - 1,
                                                            Math.ceil(filteredData.length / PAGE_SIZE) - 1
                                                            )
                                                        );

                                                        handleModelPageChange(page);
                                                        localStorage.setItem("modelPage", page);
                                                        }}
                                                    >
                                                        <input 
                                                        type='number' 
                                                        className='input_pagination' 
                                                        value={modelGoTo} 
                                                        onChange={(event) => setModelGoTo(event.target.value)} 
                                                        />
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

                        <div className="overview" style={{ marginTop: "32px" }}>
  
                            <div className="model_parts_table_head">
                                <div className="overview_head" style={{ justifyContent: "flex-start" }}>
                                <div className="model_basic_info_head_text">
                                    <div className="model_basic_info_head_text_div"></div>
                                    <p className="model_basic_info_head_text_para">
                                    Activity Logs
                                    </p>
                                </div>
                                </div>

                                <p className="model_basic_info_head_text_para">
                                Total Logs: {activityLogs?.length || 0}
                                </p>
                            </div>

                            <div className="overview-table-container" style={{ marginTop: "32px" }}>
                                <table className="table">
                                <thead>
                                    <tr>
                                    <th>S NO</th>
                                    <th>LOG ID</th>
                                    <th>ACTIVITY TYPE</th>
                                    <th>ACTION</th>
                                    <th>DESCRIPTION</th>
                                    <th>USER</th>
                                    </tr>
                                </thead>

                                {loader ? (
                                    <tbody>
                                    <tr>
                                        <td align="center" colSpan={6}>
                                        <LoadSpinner height="100%" />
                                        </td>
                                    </tr>
                                    </tbody>
                                ) : activityLogs?.length ? (
                                    <>
                                    <tbody>
                                        {activityLogs
                                        .slice(logPage * PAGE_SIZE, (logPage + 1) * PAGE_SIZE)
                                        .map((data, index) => (
                                            <tr key={index} className="tr-light">
                                            <td>{logPage * PAGE_SIZE + index + 1}</td>

                                            <td>
                                                <span
                                                style={{
                                                    fontWeight: 600,
                                                    color:
                                                    data.action === "Created"
                                                        ? "#36b37e"
                                                        : data.action === "Updated"
                                                        ? "#395dab"
                                                        : "#ff5630"
                                                }}
                                                >
                                                {data.log_id}
                                                </span>
                                            </td>

                                            <td>{data.activity_type}</td>
                                            <td>{data.action}</td>
                                            <td>{data.description || "-"}</td>
                                            <td>{data.user}</td>
                                            </tr>
                                        ))}
                                    </tbody>

                                    <tfoot>
                                        <tr>
                                        <td colSpan={6} style={{ padding: "0px" }}>
                                            <div className='tfoot m-2'>

                                                <p style={{ fontSize:'14px', fontWeight:'500', lineHeight:'20px', letterSpacing:'1%', color:'#A0A8B0' }}>
                                                Page {logPage + 1} of {Math.ceil(activityLogs.length / PAGE_SIZE)}
                                                </p>

                                                <div className='paginated_right'>

                                                {logPage === 0 
                                                    ? <ChevronLeftIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} />
                                                    : <ChevronLeftIcon 
                                                        onClick={() => handleLogPageChange(logPage - 1)} 
                                                        style={{ cursor: 'pointer', color:'#707784' }} 
                                                    />
                                                }

                                                {Array.from({ length: Math.ceil(activityLogs.length / PAGE_SIZE) }).map((_, index) => {
                                                    const startPage = Math.floor(logPage / 5) * 5;
                                                    const endPage = Math.min(startPage + 4, Math.ceil(activityLogs.length / PAGE_SIZE) - 1);

                                                    if (index >= startPage && index <= endPage) {
                                                    return (
                                                        <div 
                                                        key={index} 
                                                        className={index === logPage ? 'pagenum' : 'pagenum1'} 
                                                        onClick={() => handleLogPageChange(index)}
                                                        >
                                                        <p>{index + 1}</p>
                                                        </div>
                                                    );
                                                    }
                                                    return null;
                                                })}

                                                {logPage + 1 === Math.ceil(activityLogs.length / PAGE_SIZE)
                                                    ? <ChevronRightIcon style={{ opacity: 0.2, cursor: 'not-allowed' }} />
                                                    : <ChevronRightIcon 
                                                        onClick={() => handleLogPageChange(logPage + 1)} 
                                                        style={{ cursor: 'pointer', color:'#707784' }} 
                                                    />
                                                }

                                                <p className='input_pagination_text'>Go to</p>

                                                <form 
                                                    onSubmit={(event) => {
                                                    event.preventDefault();

                                                    const page = Math.max(
                                                        0,
                                                        Math.min(
                                                        Number(logGoTo) - 1,
                                                        Math.ceil(activityLogs.length / PAGE_SIZE) - 1
                                                        )
                                                    );

                                                    handleLogPageChange(page);
                                                    localStorage.setItem("logPage", page);
                                                    }}
                                                >
                                                    <input 
                                                    type='number' 
                                                    className='input_pagination' 
                                                    value={logGoTo} 
                                                    onChange={(event) => setLogGoTo(event.target.value)} 
                                                    />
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
                                        <td colSpan={6}>
                                        <h2 style={{ textAlign: "center" }}>No Activity Logs</h2>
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

            <EditCameraSerialDialog
                open={cameraSerialNumber}
                serialNumber={serialNumber}
                setSerialNumber={setSerialNumber}
                onCancel={() => {
                    setCameraSerialNumber(false);
                    getCameraSerialNumber();
                }}
                onSave={() => {
                    updateCameraSerialNumber();
                }}
            />

            <EditShiftDialog
                open={shiftDialog}
                onClose={() => setShiftDialog(false)}
                shiftData={shiftData}
                setShiftData={setShiftData}
                onSave={() => {
                    setShiftDialog(false);
                    updateShift();
                }}
            />


            {/*//////////////////////////////////SELECT VIEW/////////////////////////////////////////*/}

            <Dialog open={select_view}
            PaperProps={{
                style: {
                background:  '#fff' ,
                padding:'24px',
                margin:'0px',
                borderRadius:'10px',
                boxShadow:' 0 4px 16px 0 rgba(0, 0, 0, 0.08)',
                border:'solid 1px #f4f5f6',
                width: '1160px',
                height: '1000px',
                overflowY: 'auto',
                },
            }}
            maxWidth={false} 
            fullWidth={true}
            >

                <DialogTitle sx={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:'0px',margin:'0px 0px 14px 0px'}}>
                    <div className='dialog_title_left'>
                        <div className='dialog_title_box' style={{width:'8px'}}></div>
                        <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623'}}>Select View ({annotatePart_id})</p>
                    </div>
                    <div className='dialog_title_right' onClick={()=> setSelectView(false)} style={{cursor:'pointer'}}>
                        <img src={Cross1} alt='cross1' />
                    </div>
                    
                </DialogTitle>
                <div className='dialog_line'></div> 


                <DialogContent sx={{
                    padding: '5px',
                    margin: '5px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    justifyContent: 'center',
                    alignItems: 'start',   
                    gap: '20px',
                    overflowY: 'auto',     
                    maxHeight: '80vh'       
                    }}
                >

                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_1`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_1'); getBoxElements('camera_1')}}/>
                    {/* <img src={dummy} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_1'); getBoxElements('camera_1')}}/> */}
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 1</p>
                </div>
                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_2`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_2'); getBoxElements('camera_2')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 2</p>
                </div>

                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_3`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_3'); getBoxElements('camera_3')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 3</p>
                </div>
                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_4`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_4'); getBoxElements('camera_4')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 4</p>
                </div>

                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_5`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_5'); getBoxElements('camera_5')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 5</p>
                </div>
                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_6`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_6'); getBoxElements('camera_6')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 6</p>
                </div>

                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_7`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_7'); getBoxElements('camera_7')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 7</p>
                </div>
                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_8`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_8'); getBoxElements('camera_8')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 8</p>
                </div>

                <div className='select_view'>
                    <img src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/camera_9`} alt='left image' onClick={()=>{ setSelectView(false);setAnnotationDialog(true); setAnnotateView('camera_9'); getBoxElements('camera_9')}}/>
                    <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623', textAlign:'center', marginTop:'10px'}}>Camera - 9</p>
                </div>
                
                </DialogContent>


                

            </Dialog>

            {/*//////////////////////////////////ANNOTATION/////////////////////////////////////////*/}

            <Dialog open={annotationDialog}
            PaperProps={{
                style: {
                background:  '#fff' ,
                padding:'24px',
                margin:'0px',
                borderRadius:'10px',
                boxShadow:' 0 4px 16px 0 rgba(0, 0, 0, 0.08)',
                border:'solid 1px #f4f5f6',
                width: '70%',
                height: '80%'
                },
            }}
            maxWidth={false} 
            fullWidth={true}
            >

                <DialogTitle sx={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:'0px',margin:'0px 0px 14px 0px'}}>
                    <div className='dialog_title_left'>
                        <div className='dialog_title_box' style={{width:'8px'}}></div>
                        <p className='dialog_title_text' style={{fontFamily:'Inter', color:'#101623'}}>Add Or Edit Elements  ({annotatePart_id}) {annotateView}</p>
                    </div>
                    
                    <div style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: "10px",
                        marginBottom: "10px"
                    }}>
                        <button
                            onClick={handleZoomOut}
                            style={{
                                padding: "6px 12px",
                                borderRadius: "6px",
                                border: "1px solid #ccc",
                                cursor: "pointer"
                            }}
                        >
                            -
                        </button>

                        <span style={{ fontWeight: 600 }}>
                            {zoom}%
                        </span>

                        <button
                            onClick={handleZoomIn}
                            style={{
                                padding: "6px 12px",
                                borderRadius: "6px",
                                border: "1px solid #ccc",
                                cursor: "pointer"
                            }}
                        >
                            +
                        </button>

                        <button
                            onClick={handleResetZoom}
                            style={{
                                padding: "6px 12px",
                                borderRadius: "6px",
                                border: "1px solid #ccc",
                                cursor: "pointer"
                            }}
                        >
                            Reset
                        </button>
                    </div>  

                    <div className='dialog_title_right ml-2 h-10 w-10' onClick={()=> {setAnnotationDialog(false);handleCleanup(); setNewBoxes([]); setDeletedBoxList([]); handleResetZoom()}} style={{cursor:'pointer'}}>
                        <img src={Cross1} alt='cross1' />
                    </div>
                    
                </DialogTitle>
                <div className='dialog_line'></div> 


                <DialogContent sx={{padding:'0px',margin:'0px',display:'flex',flexDirection:'row',justifyContent:'space-around',alignItems:'center', gap:'10px'}}>
                                   
                    <div onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}   ref={containerRef} style={{width:'100%', height:'calc(100% - 20px)', backgroundColor:'gray', border:'2px solid black', position:'relative',overflow:'auto'}}>
                        

                        <div
                            className="annotation-dropdown"
                            style={{
                                position: "absolute",
                                display: annotationDrop ? "flex" : "none",
                                flexDirection: "column",
                                gap: "8px",
                                zIndex: 100,
                                top: dropdownTop,
                                left: dropdownLeft,
                                background: "#fff",
                                padding: "12px",
                                borderRadius: "8px",
                                border: "1px solid #d0d5dd",
                                boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
                                width: "180px"
                            }}

                            onMouseDown={(e) => e.stopPropagation()}
                            onMouseUp={(e) => e.stopPropagation()}
                        >

                            <select
                                value={selectedValue}
                                onChange={handleSelectChange}
                                style={{
                                    width: "100%",
                                    height: "34px",
                                    padding: "6px 8px",
                                    borderRadius: "6px",
                                    border: "1px solid #ccc",
                                    fontSize: "13px"
                                }}
                                onMouseDown={(e) => e.stopPropagation()}
                                onMouseUp={(e) => e.stopPropagation()}
                            >
                                <option value="">Select Feature</option>
                                {dropDownLabels.map((item, index) => (
                                <option key={index} value={item.value}>
                                    {item.value}
                                </option>
                                ))}
                            </select>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px"
                                }}
                                onMouseDown={(e) => e.stopPropagation()}
                                onMouseUp={(e) => e.stopPropagation()}
                            >
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Tolerance"
                                    value={toleranceValue}
                                    onChange={(e) => setToleranceValue(e.target.value)}
                                    disabled={!selectedValue}
                                    style={{
                                        flex: 1,
                                        height: "34px",
                                        padding: "6px 8px",
                                        borderRadius: "6px",
                                        border: "1px solid #ccc",
                                        fontSize: "13px"
                                    }}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onMouseUp={(e) => e.stopPropagation()}
                                />
                                <span
                                style={{
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    color: "#344054"
                                }}
                                >
                                %
                                </span>
                            </div>

                            <button
                                disabled={!selectedValue || !toleranceValue}
                                onClick={() => {
                                    const newBox = {
                                        box: "new",
                                        location: location,
                                        class: selectedValue,
                                        tolerance: toleranceValue
                                    };

                                    setNewBoxes([...newboxes, newBox]);

                                    setAnnotationDrop(false);
                                    setSelectedValue("");
                                    setToleranceValue("");
                                    setStartPoint({ x: 0, y: 0 });
                                    setEndPoint({ x: 0, y: 0 });
                                }}
                                style={{
                                    marginTop: "4px",
                                    width: "100%",
                                    height: "36px",
                                    background: "#395dab",
                                    color: "#fff",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    borderRadius: "6px",
                                    border: "none",
                                    cursor: "pointer",
                                    opacity: selectedValue && toleranceValue ? 1 : 0.6
                                }}
                                onMouseDown={(e) => e.stopPropagation()}
                                onMouseUp={(e) => e.stopPropagation()}
                            >
                                Save
                            </button>

                        </div>

                        <div 
                            style={{
                                position:'absolute',
                                width:'100%',
                                height:'100%',
                                transform: `scale(${1 + zoom / 100})`,
                                transformOrigin: 'top left',
                                top:`${imageMargin[0]}px`,
                                left:`${imageMargin[1]}px`,
                                pointerEvents:'auto'
                            }}
                            
                        >

                                <img ref={imageRef} src={`${IP_ADDRESS}/real_image/${localStorage.token}/${annotatePart_id}/${annotateView}`} style={{pointerEvents:'none', userSelect:'none',margin:'0px'}} width='100%' height='100%' onLoad={getImageInfo}  draggable="false"/>
                                {/* <img ref={imageRef} src={dummy} style={{pointerEvents:'none', userSelect:'none',margin:'0px'}} width='100%' height='100%' onLoad={getImageInfo}  draggable="false"/> */}
                                    {
                                        true && (
                                        
                                            <div
                                            style={{
                                                position: 'absolute',
                                                left: (Math.min(startPoint.x, endPoint.x))*imgWidth,
                                                top: (Math.min(startPoint.y, endPoint.y))*imgHeight,
                                                width: (Math.abs(startPoint.x - endPoint.x))*imgWidth,
                                                height: Math.abs(startPoint.y - endPoint.y)*imgHeight,
                                                border: '2px solid blue',
                                                pointerEvents: 'none',
                                                color:'red',
                                                fontSize:'12px',
                                                fontWeight:'600',
                                            }}
                                            >
                                            
                                            </div> 
                                        )
                                    }
                                    {
                                        newboxes.map((item,index) => {
                                            const arrValues = convertFloat(item.location);

                                            const boxWidth = arrValues[2] * imgWidth;
                                            const boxHeight = arrValues[3] * imgHeight;

                                            const x = (arrValues[0] * imgWidth) - (boxWidth / 2);
                                            const y = (arrValues[1] * imgHeight) - (boxHeight / 2);

                                            return (
                                                <div
                                                    key={index}
                                                    style={{
                                                    position: "absolute",
                                                    left: x,
                                                    top: y,
                                                    width: boxWidth,
                                                    height: boxHeight,
                                                    border: item.box === "old" ? "2px solid yellow" : "2px solid red"
                                                    }}
                                                    onClick={() => {
                                                    setDelpartname(item.part_name);
                                                    setDelclass(item.class);
                                                    setDellocation(item.location);
                                                    }}
                                                >

                                                <DangerousIcon
                                                    style={{
                                                        position: "absolute",
                                                        top: "-10px",
                                                        right: "-10px",
                                                        fontSize: "16px",
                                                        background: "white",
                                                        borderRadius: "50%",
                                                        cursor: "pointer"
                                                    }}
                                                    onClick={() =>
                                                        handleRemoveBox(item.location, item.class, item.box, item.tolerance)
                                                    }
                                                />
                                                    <div
                                                    style={{
                                                        position: "absolute",
                                                        top: "-24px",
                                                        left: "0px",
                                                        display: "flex",
                                                        gap: "12px",
                                                        fontSize: "12px",
                                                        fontWeight: 600,
                                                        whiteSpace: "nowrap",
                                                        pointerEvents: "none"
                                                    }}
                                                    >
                                                    <span style={{ color: "white" }}>{item.class}</span>
                                                    <span style={{ color: "white" }}>Tol: {item.tolerance}</span>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    }

                        </div>
                                
                    </div>
                </DialogContent>

                <div style={{width:'100%', display:'flex', justifyContent:'center', gap:'20px'}}>
                <div style={{display:'flex', gap:'5px'}}>
                    <div style={{backgroundColor:'red', height:'15px', width:'15px', border:'1px solid black', display:'flex', margin:'auto'}}></div> Edited Box
                </div>
                <div style={{display:'flex', gap:'5px'}}>
                    <div style={{backgroundColor:'yellow', height:'15px', width:'15px', border:'1px solid black', display:'flex', margin:'auto'}}></div> Original Box
                </div>
                <div style={{display:'flex', gap:'5px'}}>
                    <div style={{backgroundColor:'blue', height:'15px', width:'15px', border:'1px solid black', display:'flex', margin:'auto'}}></div> Selected Box
                </div>
                </div>

                <DialogActions sx={{padding:'0px', display:'flex',flexDirection:'row',gap:'12px',margin:'0px'}}>
                <button onClick={()=> {setAnnotationDialog(false); handleCleanup();setNewBoxes([]); setDeletedBoxList([]); getMasterCopyList(); handleResetZoom()}} style={{margin:'0px' }} type='button' className='config_cancel_button' >
                    Cancel
                </button>

                <button
                    onClick={async () => {
                        setLoader(true);

                        await add_box_element();
                        await delete_box_element();
                        await getMasterCopyList();
                        await getActivityLogs();  
                        handleCleanup();

                        setAnnotationDialog(false);
                        setLoader(false);
                        handleResetZoom();

                    }}
                    style={{ margin: "0px", backgroundColor: "#395dab", color: "#fff" }}
                    type="button"
                    className="config_submit_button"
                    >
                    Save Changes
                </button>

                </DialogActions>

            </Dialog>

        </>
    )
}


export default Configure;