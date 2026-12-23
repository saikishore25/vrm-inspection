import React,{useState,useEffect,useMemo, useContext} from 'react'
import './InspectionDetails.css'
import { useNavigate, useParams } from 'react-router-dom';
import Export from '../../images/Export.svg';
import {jsPDF} from 'jspdf';
import 'jspdf-autotable'
import axios from 'axios';
import classLabels from '../../utils/class_labels.json';
import defect_labels from '../../utils/defect_labels.json';
import { useApp } from '../../contexts/AppContext';
import Navbar from '../../components/Navbar';
import ZoomableImageWithBoundingBoxes from '../../components/ZoomablemageWithBoundingBoxes';

const InspectionDetails = ()=>{

    const {IP_ADDRESS, user} = useApp()
    const navigate = useNavigate();
    const {id} = useParams();
    const [data, setData] = useState([]);
    const [loader,setLoader] = useState(false)
    const [defectPage, setDefectPage] = useState(0);
    const [modalOpen, setModalOpen] = useState(false);
    const [activeCamera, setActiveCamera] = useState(0);
    const [boundingBoxesData,setBoundingBoxesData] = useState({})
    const [defectsData, setDefectsData] = useState([])
    const [positionCheck, setPositionCheck] = useState({});

    

    useEffect(() => {

        const fetchReviewData = async () => {

            try {
                setLoader(true);

                const res = await axios.get(`${IP_ADDRESS}/api/inspection/get-inspection-details/${id}`);
                const responseData = res?.data || [];
                setData(responseData);

                if(responseData.length > 0){
                    const row = responseData[0];

                    const reports = classLabels.map(item => ({
                        type: item.value,
                        count: `${row[item.key] ?? 0}/${row[`total_${item.key}`] ?? 0}`,
                    }));
                    setReportsData(reports);

                    const defects = defect_labels.map(item => ({
                        key: item.key,
                        value: item.value,
                        count: row[item.key] ?? 0,
                    }));
                    setDefectsData(defects);
                }

            } 
            catch (error) {
                console.error("Error fetching review data:", error);
            } 

            finally {
                setTimeout(() => {
                    setLoader(false);
                }, 500);
            }
        };

        fetchReviewData();
    }, [id]);


    const handleDefectPageChange = (newPage) => {
      setDefectPage(newPage);
    };


    const [reportsData, setReportsData] = useState(
        classLabels.map(item => ({
            type: item.value, 
            count: "0/0"
        }))
    );

    console.log("Defects Data:", defectsData);
    function formatDate(date) {
        date= new Date(date);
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

    const loadImageAsBase64 = async (url) => {
        try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Image not found");
        const blob = await response.blob();

        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
        } catch (err) {
        console.warn(`Skipping image: ${url}`, err);
        return null;
        }
    };
  
    const generatePDF = async () => {
        
        if (!data || !data[0]) return;

        const doc = new jsPDF();

        doc.setFontSize(15);
        doc.setTextColor("#000000");
        doc.text("VRM METAZINE PARTS INSPECTION", 110, 20, { align: "center" });

        doc.setDrawColor(0);
        doc.setLineWidth(0.2);
        doc.line(10, 30, 200, 30);

        doc.autoTable({
            body: [[
            "Created On: " + formatDate(new Date()),
            `Created by: ${user?.firstname}`
            ]],
            startY: 35,
            theme: "striped",
        });

        doc.autoTable({
            body: [[
            `INSPECTION ID: ${data[0]?.inspection_id}`,
            `PART ID: ${data[0]?.variant_id}`,
            ]],
            startY: doc.autoTable.previous.finalY + 5,
            theme: "striped",
        });

        doc.autoTable({
            body: [[
            `USER: ${user?.access}`,
            "DATE & TIME: " + formatDate(data[0]?.datetime),
            `SHIFT: ${data[0]?.shift === 1 ? "A" : data[0]?.shift === 2 ? "B" : "C"}`
            ]],
            startY: doc.autoTable.previous.finalY + 5,
            theme: "striped",
        });

        doc.autoTable({
            body: [[
            `DETECTED: ${
                classLabels.reduce((sum, item) => sum + data[0]?.[item.key], 0)
            } / ${data[0]?.total_parts}`,
            `MISSING ELEMENTS: ${
                data[0]?.total_parts -
                classLabels.reduce((sum, item) => sum + data[0]?.[item.key], 0)
            }`,
            `STATUS: ${data[0]?.result === 1 ? "OK" : data[0]?.result === 0 ? "NG" : "FOK"}`
            ]],
            startY: doc.autoTable.previous.finalY + 5,
            theme: "striped",
        });

        const startY = doc.autoTable.previous.finalY + 10;
        doc.setFontSize(14);
        doc.text("ELEMENT LIST", 15, startY);

        const failedPartsData = classLabels.map(
            (item, index) => `${item.value} - ${reportsData[index].count}`
        );

        doc.autoTable({
            body: failedPartsData.map(v => [v]),
            startY: startY + 5,
            theme: "striped",
            margin: { left: 15 },
        });

        doc.setFontSize(16);
        doc.text("Inspection Images", 15, doc.autoTable.previous.finalY + 10);

        const imgWidth = 170;
        const imgHeight = 50;

        const images = [
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_1/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 1" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_2/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 2" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_3/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 3" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_4/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 4" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_5/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 5" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_6/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 6" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_7/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 7" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_8/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 8" },
            { src: `${IP_ADDRESS}/images/${localStorage.token}/camera_9/${data[0]?.datetime.slice(0,10).replace(/-/g,"")}/${data[0]?.inspection_id}`, label: "CAMERA - 9" },
        ];

        let currentY = doc.autoTable.previous.finalY + 20;

        for (const img of images) {
            if (doc.internal.pageSize.height - currentY < imgHeight + 20) {
            doc.addPage();
            currentY = 25;
            }

            doc.setFontSize(14);
            doc.text(img.label, 15 + imgWidth / 2, currentY, { align: "center" });

            const base64 = await loadImageAsBase64(img.src);
            if (base64) {
            doc.addImage(base64, "JPEG", 15, currentY + 5, imgWidth, imgHeight);
            }

            currentY += imgHeight + 15;
        }

        doc.save(`Inspection_report_${data[0]?.inspection_id}.pdf`);
    };


    const getBoundingBoxesByInspectionID = async (id) => {
        try {
            const res = await axios.get(
            `${IP_ADDRESS}/api/inspection/get-bounding-boxes-by-inspection-id/${id}`
            );

            console.log("ResponseData:", res.data);

            if (res.data.success) {
            setBoundingBoxesData(res.data.data[0].bounding_boxes);
            return;
            }

            console.error(
            "Failed to fetch bounding boxes:"
            );
            setBoundingBoxesData({});
        } 
        
        catch (error) {
            console.error("Error fetching bounding boxes:", error);
            setBoundingBoxesData({});
        }
    };

    const getPositionCheckByInspectionId = async (id) => {
        try {

            const res = await axios.get(`${IP_ADDRESS}/api/inspection/get-position-check/${id}`);

            if (res.data.success) {
            setPositionCheck(res.data.data || {});
            } 
            
            else {
            setPositionCheck({});
            }

        } 
        catch (err) {
            console.error("Position check fetch error:", err);
            setPositionCheck({});
        }
    };

    const positionTableData = useMemo(() => {

  const rows = [];

  if (!positionCheck) return rows;

  Object.entries(positionCheck).forEach(([cam, camData]) => {

    const boxes = camData?.bounding_boxes;

    if (!boxes) return;

    Object.entries(boxes).forEach(([defect, defectData]) => {

      const ngCount = defectData?.ng?.length || 0;

      if (ngCount > 0) {   // show only NG

        rows.push({
          camera: cam.replace("cam_", "CAMERA "),
          defect,
          count: ngCount,
        });

      }

    });

  });

  return rows;

}, [positionCheck]);




    const missing = data[0]
        ? classLabels.reduce((sum, item) => {
            const total = data[0]?.[`total_${item.key}`] ?? 0;
            const found = data[0]?.[item.key] ?? 0;
            return sum + (total - found);
            }, 0)
        : 0;


    useEffect(()=>{

        getBoundingBoxesByInspectionID(id);
        getPositionCheckByInspectionId(id);

    },[id])

    // console.log("InspectionDetails BoundingBoxesData:", boundingBoxesData);
    // console.log("InspectionDetails Data:", data);
    // console.log("Position Check", positionCheck)


    return (

        <>

            <div className="inspection-page">

                <Navbar />

                <div className="inspection-container">

                    <div className="inspection-header">
                        <h2>Inspection Details</h2>

                        <button className="export-btn" onClick={generatePDF}>
                            <span>Export</span>
                            <img src={Export} alt="export" />
                        </button>
                    </div>

                    <div className="inspection-card">

                    <div className="inspection-info">

                        <div className="info-row">
                        <div className="info-item">
                            <span>INSPECTION ID</span>
                            <p>{data[0]?.inspection_id}</p>
                        </div>

                        <div className="info-item">
                            <span>PART ID</span>
                            <p>{data[0]?.variant_id}</p>
                        </div>

                        <div className="info-item">
                            <span>USER INSPECTED</span>
                            <p>{data[0]?.user}</p>
                        </div>

                        <div className="info-item">
                            <span>INSPECTION DATE & TIME</span>
                            <p>{data[0]?.datetime ? formatDate(data[0]?.datetime) : "-"}</p>
                        </div>
                        </div>

                        <div className="info-row">
                        <div className="info-item">
                            <span>SHIFT</span>
                            <p>{data[0]?.shift === 1 ? "A" : data[0]?.shift === 2 ? "B" : "C"}</p>
                        </div>

                        <div className="info-item">
                            <span>DETECTED / TOTAL</span>
                            <p>{data[0]?.total_parts - missing} / {data[0]?.total_parts}</p>
                        </div>

                        <div className="info-item danger">
                            <span>NO OF MISSING ELEMENTS</span>
                            <p>{missing}</p>
                        </div>

                        <div className="info-item">
                            <span>STATUS</span>
                            <p
                            className={
                                data[0]?.result === 1 ? "status-ok" :
                                data[0]?.result === 0 ? "status-ng" :
                                data[0]?.result === 2 ? "status-fok" : "status-fng"
                            }
                            >
                            {data[0]?.result === 1 ? "OK" :
                            data[0]?.result === 0 ? "NG" :
                            data[0]?.result === 2 ? "FOK" : "FNG"}
                            </p>
                        </div>
                        </div>

                    </div>

                    <div className="inspection-content">

                        <div className="inspection-left">

                        <p className="section-title">CHILD PARTS LIST</p>
                        <table className="table">
                            <thead>
                            <tr>
                                <th>CLASS NAME</th>
                                <th>COUNT</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loader ? (
                                <tr><td colSpan="2">Loading...</td></tr>
                            ) : reportsData?.length ? (
                                reportsData.map((item, i) => (
                                <tr key={i}>
                                    <td>{item.type}</td>
                                    <td>{item.count}</td>
                                </tr>
                                ))
                            ) : (
                                <tr><td colSpan="2">No Data</td></tr>
                            )}
                            </tbody>
                        </table>

                        <p className="section-title">DEFECTS LIST</p>
                        <table className="table">
                            <thead>
                            <tr>
                                <th>DEFECT NAME</th>
                                <th>COUNT</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loader ? (
                                <tr><td colSpan="2">Loading...</td></tr>
                            ) : defectsData?.length ? (
                                defectsData.map((item, i) => (
                                <tr key={i}>
                                    <td>{item.key}</td>
                                    <td>{item.count}</td>
                                </tr>
                                ))
                            ) : (
                                <tr><td colSpan="2">No Data</td></tr>
                            )}
                            </tbody>
                        </table>

                        <p className="section-title">POSITION CHECK</p>

                        <div
                        style={{
                            maxHeight: "220px",     // adjust height as needed
                            overflowY: "auto",
                            border: "1px solid #ddd",
                            borderRadius: "6px"
                        }}
                        >

                        <table className="table">

                            <thead>
                            <tr>
                                <th>CAMERA</th>
                                <th>DEFECT</th>
                                <th>NG COUNT</th>
                            </tr>
                            </thead>

                            <tbody>

                            {positionTableData.length ? (

                                positionTableData.map((row, i) => (
                                <tr key={i}>
                                    <td>{row.camera}</td>
                                    <td>{row.defect}</td>
                                    <td>{row.count}</td>
                                </tr>
                                ))

                            ) : (
                                <tr>
                                <td colSpan="3">No Position Defects</td>
                                </tr>
                            )}

                            </tbody>

                        </table>

                        </div>


                        </div>

                        <div className="inspection-right">
                        <p className="section-title">INSPECTION IMAGES</p>

                        <div className="camera-grid">
                            {[1,2,3,4,5,6,7,8,9].map(cam => (
                            <div
                                key={cam}
                                className="camera-card"
                                onClick={() => {
                                    setActiveCamera(cam);
                                    setModalOpen(true);
                                }}
                            >
                                <p>CAMERA {cam}</p>
                                <img
                                src={`${IP_ADDRESS}/images/${localStorage.token}/camera_${cam}/${data[0]?.datetime
                                    ?.slice(0,10)
                                    ?.replace(/-/g,"")}/${id}`}
                                alt={`Camera ${cam}`}
                                />
                            </div>
                            ))}
                        </div>
                        </div>

                    </div>
                    </div>
                </div>

                <ZoomableImageWithBoundingBoxes
                    open={modalOpen}
                    onClose={() => setModalOpen(false)}
                    cam={activeCamera}
                    imageSrc={`${IP_ADDRESS}/images/${localStorage.token}/camera_${activeCamera}/${data[0]?.datetime
                    ?.slice(0,10)
                    ?.replace(/-/g,"")}/${id}`}
                    parts={classLabels}
                    boundingBoxes={boundingBoxesData?.[`cam_${activeCamera}`]}
                />

            </div>


        </>
    )
}

export default InspectionDetails;