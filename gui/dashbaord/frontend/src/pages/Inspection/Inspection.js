import Navbar from "../../components/navbar/Navbar.js";
import "./Inspection.css";
import { useState, useEffect, useRef, useContext, useMemo } from "react";
import Popup from "../../components/popup/Popup.js";
import { fault_headers, parts_headers } from "../../utils/initialData.js";
import useROS from "../../hooks/useRos.js";
import classLabels from "../../utils/class_labels.json";
import defectLabels from "../../utils/defect_labels.json";
// import useRedis from "../../hooks/useRedis.js";
import { useNavigate } from "react-router-dom";
import Card, { BoxHeader } from "../../components/cards/Card.js";
import Table from "../../components/tables/Table.js";
import {
  SaveRecipeApi,
  GetPartsListApi,
  InspectionResultApi,
  UploadImagesApi,
  UpdateRecipeApi,
  DeleteRecipeApi
} from "../../services/inspectionService.js";
import defualt_camera_icon from "../../images/default_camera_icon.png";
import { message, Tabs, Image, Switch } from "antd";
import { Pagination } from "../../components/cards/Card.js";
import { EditSvg, ListSvg } from "../../components/svgicons/SvgIcons.js";
import axios from "axios";
import {
  SignoutButton,
  SearchButton,
} from "../../components/buttons/Button.js";
import { useApp } from "../../contexts/AppContext.js";
import { Popover } from "antd";
import ZoomableImageWithBoundingBoxes from "../../components/ZoomablemageWithBoundingBoxes.js";
import FaultTable from "../../components/FaultTable.js";
import { baseURL } from "../../services/inspectionService.js";
import { socket } from "../../configs/socketConfig.js";

const Inspection = ()=>{


    const {
        isConnected,
        publishPBStatus,
        publishRecipe,
        images,
        inspectionResult,
        setImages,
        setInspectionResult,
        io,
        manualActionInputs,
        machineState,
        plc,
        pressure,
        cameraStatus1,
        cameraStatus2,
        cameraStatus3,
        cameraStatus4,
        cameraStatus5,
        cameraStatus6,
        cameraStatus7,
        cameraStatus8,
        cameraStatus9,
        power,
        popupData,
        publishStartStop,
        publishLoadImage,
        publishManualActionOutput,
        publishAlarmStatus,
        publishFOKStatus,
        imageGateRef
    } = useROS();


    const [partsList, setPartsList] = useState([]);
    const [showAllPositionNG, setShowAllPositionNG] = useState(false);
    const [loader, setLoader] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [activeCamera, setActiveCamera] = useState(0);
    const [dataInputs, setDataInputs] = useState(null);  
    const [inspectionStatus, setInspectionStatus] = useState("Stop");
    const [outputGoToNumber, setOutputGoToNumber] = useState("");
    const [outputPage, setOutputPage] = useState(0);
    const [searchValue, setSearchValue] = useState("");
    const [page, setPage] = useState(0); 
    const [selectedPart, setSelectedPart] = useState(null); 
    const [loadedRecipePartName, setLoadedRecipePartName] = useState(null);
    const [selectedTab, setSelectedTab] = useState("2"); 
    const uploadInspectionsRef = useRef(false);
    const uploadedRef = useRef(false);
    const [prevDataInputs, setPrevDataInputs] = useState({});
    const [guideSwitchType, setGuideSwitchType] = useState(true);
    const [pitchSwitchType, setPitchSwitchType] = useState(true);
    const [armSwitchType, setArmSwitchType] = useState("JOG");
    const [loading, setLoading] = useState(false);
    const [inputPage, setInputPage] = useState(0);
    const [screenType, setScreenType] = useState("recipe");
    const [dataPopUptitle, setDataPopUpTitle] = useState("NEW RECIPE CREATION");
    const [dataPopUp, setDataPopUp] = useState(false);
    const [dataPopUpMessage, setDataPopUpMessage] = useState(null);
    const [inputGoToNumber, setInputGoToNumber] = useState("");
    const [manualActionOutputs, setManualActionOutputs] = useState({});
    const [last24Hr, setLast24Hr] = useState({});
    const [faults, setFaults] = useState([]);
    const [faultPage, setFaultPage] = useState(0);
    const [faultLoading, setFaultLoading] = useState(false);


    const [inspectionResultCounts, setInspectionResultCounts] = useState({
        totalInspection: 0,
        ok: 0,
        ng: 0,
        fok: 0,
        fng: 0
    });

    const [delayPassed, setDelayPassed] = useState(false);
    const cameraStatuses = [
        { name: "Camera 1", status: cameraStatus1 },
        { name: "Camera 2", status: cameraStatus2 },
        { name: "Camera 3", status: cameraStatus3 },
        { name: "Camera 4", status: cameraStatus4 },
        { name: "Camera 5", status: cameraStatus5 },
        { name: "Camera 6", status: cameraStatus6 },
        { name: "Camera 7", status: cameraStatus7 },
        { name: "Camera 8", status: cameraStatus8 },
        { name: "Camera 9", status: cameraStatus9 },
    ];
    // console.log("camera statuses: ", cameraStatuses)
    const [inputErrors, setInputErrors] = useState({
        guide_distance: null,
        arm_position: null,
        pitch_distance: null,
        part_name: null,
    });
    
    const [alarms, setAlarms] = useState({
        heart_bypass: false,
        guide_servo_alarm_bypass: false,
        conv_servo_alarm_bypass: false,
        rej_cyl_fwd_timeout_error_bypass: false,
        rej_cyl_rev_timeout_error_bypass: false,
        e_stop_1_bypass: false,
        e_stop_2_bypass: false,
        e_stop_3_bypass: false,
        cv_inspection_done_timeout_bypass: false,
        cv_result_timeout_bypass: false,
        air_pressure_low_bypass: false,
        ups_status_bypass: false,
        rh_door_alarm_bypass: false,
        lh_door_alarm_bypass: false,
        guide_lh_limit_alarm_bypass: false,
        guide_rh_limit_alarm_bypass: false,
    });

    // console.log("Alarms: ", alarms);
    const items = [
        {
            key: "1",
            label: "INSPECTION SCREEN",
        },
        {
            key: "2",
            label: "HMI SCREEN",
        },
    ];
    const {IP_ADDRESS, logout, user} = useApp();
    const navigate = useNavigate();
    
    // console.log("The User: ", user)
    const ITEMS_PER_PAGE = 5;

    const inputArray = Object.entries(io?.input || {});
    const outputArray = Object.entries(io?.output || {});

    const isRecipeLoaded = useMemo(() => {
        return (
            selectedPart &&
            loadedRecipePartName === selectedPart.part_name
        );
    }, [selectedPart, loadedRecipePartName]);


    const aggregateBoundingBoxCounts = useMemo(() => {
        const ignore = new Set(["dent", "scratch"]);
        const result = {};

        const cams = inspectionResult?.bounding_boxes || {};

        Object.values(cams).forEach(cam => {
            Object.entries(cam).forEach(([part, data]) => {
            if (ignore.has(part)) return;

            if (!result[part]) result[part] = { ok: 0, ng: 0 };

            if (Array.isArray(data)) return;
            
            result[part].ok += data.ok?.length || 0;
            result[part].ng += data.ng?.length || 0;
            });
        });

        return result;
    }, [inspectionResult]);


    useEffect(() => {
        if (
            popupData &&
            popupData.title === "Error" &&
            popupData.data &&
            (
            (Array.isArray(popupData.data?.description?.cause) &&
                popupData.data.description.cause.length > 0) ||
            (Array.isArray(popupData.data?.description?.remedy) &&
                popupData.data.description.remedy.length > 0)
            )
        ) {
            setDataPopUp(true);
            setDataPopUpTitle("Error");
            setDataPopUpMessage(popupData.data);
        }
    }, [popupData]);

    useEffect(() => {
    if (
        dataPopUp &&
        dataPopUptitle === "Error" &&
        !dataPopUpMessage
    ) {
        setDataPopUp(false);
    }
    }, [dataPopUp, dataPopUptitle, dataPopUpMessage]);



    useEffect(() => {
        return () => {
        setDataPopUp(false);
        setDataPopUpTitle("NEW RECIPE CREATION");
        setDataPopUpMessage(null);
        };
    }, []);

    const handleAlarmChange = (key, value) => {
        setAlarms(prev => {
            const updatedAlarms = {
                ...prev,
                [key]: value,
            };

            publishAlarmStatus(updatedAlarms); 
            return updatedAlarms;
        });
    };


    const alarmTextStyle = (status) => ({
        backgroundColor: status ? "green" : "#395dab"
    });
    

    // const handleAddInput = () => {
    //   const newCameraKey = `cam${Object.keys(dataInputs?.defects || {}).length + 1}`;
    //   setDataInputs((prev) => ({
    //     ...prev,
    //     defects: {
    //       ...prev?.defects,
    //       [newCameraKey]: {},
    //     },
    //   }));
    // };

    // const handleDeleteInput = (key) => {
    //   setDataInputs((prev) => {
    //     const temp_defects = { ...prev.defects };
    //     delete temp_defects[key];

    //     return {
    //       ...prev,
    //       defects: temp_defects,
    //     };
    //   });
    // };
    const defectLabelToKeyMap = useMemo(() => {
        const map = {};
        defectLabels.forEach(({ key, value }) => {
            map[value.trim().toLowerCase()] = key;
        });
        return map;
    }, []);

    const handleSelectChange = (key, value, max) => {
        let errorMessage = "";

        // If it's a numeric field, convert to number for validation
        const numericValue = max ? Number(value) : "";

        // Range validation (only applies when max is provided and it's a number field)
        if (value !== "" && max !== undefined && !isNaN(numericValue)) {
        if (numericValue < 0 || numericValue > max) {
            errorMessage = `${(key.charAt(0).toUpperCase() + key.slice(1)).replace(
            "_",
            " "
            )} must be between 0 and ${max}.`;
            setInputErrors((prev) => ({
            ...prev,
            [key]: errorMessage,
            }));
            return;
        }
        }

        // Alphanumeric check for part_name
        else if (key === "part_name" && !/^[a-z0-9]+$/i.test(value)) {
        errorMessage = "Part Name must be alphanumeric only.";
        setInputErrors((prev) => ({
            ...prev,
            [key]: errorMessage,
        }));
        setDataInputs((prev) => ({
            ...prev,
            [key]: value,
        }));
        return;
        }

        if (key === "defects") {
        setDataInputs((prev) => {
            return {
            ...prev,
            [key]: value
            };
        });
        return;
        }

        // Update state
        setDataInputs((prev) => ({
        ...prev,
        [key]: value,
        }));

        // Clear error message
        setInputErrors((prev) => ({
        ...prev,
        [key]: null,
        }));
    };


    useEffect(() => {

        const handleKeyDown = (e) => {
        if(e.key === "F5" || (e.ctrlKey && e.key.toLowerCase() === "r")){

            e.preventDefault();
        }
        };

        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };

        const handlePopState = () => {
            window.history.pushState(null, "", window.location.href);
        };

        window.history.pushState(null, "", window.location.href);
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("beforeunload", handleBeforeUnload);
        window.addEventListener("popstate", handlePopState);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("beforeunload", handleBeforeUnload);
            window.removeEventListener("popstate", handlePopState);
        };
    }, [inspectionStatus]);

    const handleGoBack = () => {
        if (inspectionStatus === "Start") {
        message.error("Please stop the inspection to EXIT");
        } else {
        navigate("/");
        }
    };

    const handleInspectionStatus = () => {
        if (selectedPart === null || !isRecipeLoaded) {
        message.error("Please Load the recipe before starting the inspection");
        return;
        }
        const nextStatus = inspectionStatus === "Stop" ? "Start" : "Stop";
        setInspectionStatus(nextStatus);
        if (isConnected) {
        publishStartStop(nextStatus.toLowerCase());
        console.log(
            `[ROS] Published inspection status: ${nextStatus.toLowerCase()}`
        );
        } else {
        console.log("ROS not connected. Could not publish inspection status.");
        message.error("Something went wrong.");
        }
    };

    const handleForceOk = async () => {
        try {
            if (!inspectionResult?.inspection_id) {
            message.error("No inspection to force OK");
            return;
            }

            const res = await axios.put(
            `${IP_ADDRESS}/api/inspection/force-ok`,
            { inspection_id: inspectionResult.inspection_id }
            );

            publishFOKStatus(true);
            message.success("Inspection marked as FORCE OK");

            setInspectionResult((prev) => ({
                ...prev,
                result: 2
            }));

        } 
        catch (err) {
            console.error(err);
            message.error("Failed to force OK");
        }
    };


    const handleOpenDataPopUp = (item) => {
        console.log("Editing item: ", item);
        setSelectedPart(item);              
        setDataPopUp(true);
        setDataPopUpTitle("Edit Recipe");
        setDataInputs({ ...item });         
        setPrevDataInputs({ ...item });
    };

    // helper to safely convert to number
    const toNum = (val) => Number(val ?? 0);

    
    useEffect(() => {

        const insertData = async () => {

            // console.log(inspectionResult, "inspection result");
            try{
                if(inspectionResult?.inspection_id){

                    if(uploadInspectionsRef.current === inspectionResult?.inspection_id){

                        console.log("Already inserted data for this inspection");
                        return;
                    }
                    // const inputs = {
                    //     ...inspectionResult,
                    //     ...selectedPart,
                    //     user: user?.firstname || "Unknown",
                    // };

                    // console.log("Inputs: ", inputs)
                    // const result = await InspectionResultApi(inputs);
                    // console.log("Resulttt", result.data);
                    uploadInspectionsRef.current = inspectionResult?.inspection_id;
                    // console.log("last24hr count", last24Hr);
                

                    const prev = last24Hr ?? {};
                    const overall_result = inspectionResult?.result;

                    const final = {
                    total_count: toNum(prev.total_count) + 1,
                    ok_count: toNum(prev.ok_count) + (overall_result === 1),
                    ng_count: toNum(prev.ng_count) + (overall_result === 0),
                    fok_count: toNum(prev.fok_count) + (overall_result === 2),
                    fng_count: toNum(prev.fng_count) + (overall_result === 3),
                    };

                    setLast24Hr(final);
                }
            } 
            
            catch(e){

                console.log(e);
            }
        };
        if(isConnected && inspectionStatus === "Start" && inspectionResult && selectedPart) {
            insertData();
        }

    }, [inspectionResult, isConnected, inspectionStatus]);
        
    useEffect(() => {
        const saveImages = async () => {
            const {
                camera_1,
                camera_2,
                camera_3,
                camera_4,
                camera_5,
                camera_6,
                camera_7,
                camera_8,
                camera_9,
            } = images || {};
            console.log("Images", images)
            const inspection_id = inspectionResult?.inspection_id;
            const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
            
            if (
                !inspection_id ||
                !date ||
                !camera_1 ||
                !camera_2 ||
                !camera_3 ||
                !camera_4 ||
                !camera_5 ||
                !camera_6 ||
                !camera_7 ||
                !camera_8 ||
                !camera_9
            ) {
                console.log(inspection_id, "checking")
                console.log("Images or date or inspection_id not found");
                return;
            }
            
            if (uploadedRef.current === inspection_id) {
                console.log("Already uploaded images for this inspection");
                return;
            }
            
            const data = {
                inspection_id,
                images,
                date,
            };
            
            try {
                console.log("Uploading images...", data);
                await UploadImagesApi(data);
                console.log("Images uploaded successfully");
                uploadedRef.current = inspection_id;
            } catch (err) {
                console.error("Error uploading images:", err);
            }
        };
        
        if (
            isConnected &&
            images &&
            inspectionResult &&
            inspectionStatus === "Start"
        ) {
            // saveImages();
        }
    }, [inspectionResult, images, isConnected, inspectionStatus]);
        
    
    const handlePageChange = (action) => {
        setPage((prev) => {
            const maxPage = Math.max(
            0,
            Math.ceil(filteredPartsList.length / ITEMS_PER_PAGE) - 1
            );

            if (action === "prev") return Math.max(prev - 1, 0);
            if (action === "next") return Math.min(prev + 1, maxPage);
            if (typeof action === "number")
            return Math.min(Math.max(action, 0), maxPage);

            return prev;
        });
    };


    
    
    const handleCancel = () => {
        setDataPopUp(false);
        setDataInputs(null);
        setPrevDataInputs(null);
        setInputErrors({
            guide_distance: null,
            arm_position: null,
            pitch_distance: null,
            part_name: null,
        });
    };
    
    const handleClear = () => {
        setDataInputs(null);
        setInputErrors({
            guide_distance: null,
            arm_position: null,
            pitch_distance: null,
            part_name: null,
        });
    };
        

    
    const handleTabChange = (key) => {

        if(selectedTab == 1){

            setScreenType("recipe");
        }
        if (inspectionStatus === "Start") {
            message.warning("You cannot switch tabs while inspection is running.");
            return;
        }
        setSelectedTab(key);
    };

    useEffect(() => {
        const getPartsList = async () => {
            setLoader(true);
            try {
                const result = await GetPartsListApi();
                setPartsList(result?.data);
                setLoader(false);
            } catch (error) {
                message.error("Error getting parts list");
                console.log(error);
                setLoader(false);
            }
        };
        getPartsList();
    }, []);


    
    const handleScreenTypeChange = (type) => {
        setScreenType(type);
    };

    const handleInputPageChange = (action) => {
        if (action === "prev") setInputPage((prev) => prev - 1);
        else if (action === "next") setInputPage((prev) => prev + 1);
        else if (typeof action === "number") setInputPage(action);
    };

    
    const handleInputGoToNumberChange = (number) => {
        setInputGoToNumber(number);
    };

    const handleInputPageChangeOnGoToNumberChange = (event) => {
        event.preventDefault();
        const pageValue = inputGoToNumber
        ? parseInt(inputGoToNumber) >
        Math.ceil(inputArray?.length / ITEMS_PER_PAGE)
        ? Math.ceil(inputArray?.length / ITEMS_PER_PAGE) - 1
        : parseInt(inputGoToNumber) < 1
        ? 0
        : parseInt(inputGoToNumber) - 1
        : 0;
        setInputPage(pageValue);
    };

    const handleOutputPageChange = (action) => {
        if (action === "prev") setOutputPage((prev) => prev - 1);
        else if (action === "next") setOutputPage((prev) => prev + 1);
        else if (typeof action === "number") setOutputPage(action);
    };
    
    const handleOutputGoToNumberChange = (number) => {
        setOutputGoToNumber(number);
    };
    const handleOutputPageChangeOnGoToNumberChange = (event) => {
        event.preventDefault();
        const pageValue = outputGoToNumber
        ? parseInt(outputGoToNumber) >
        Math.ceil(outputArray?.length / ITEMS_PER_PAGE)
        ? Math.ceil(outputArray?.length / ITEMS_PER_PAGE) - 1
        : parseInt(outputGoToNumber) < 1
        ? 0
        : parseInt(outputGoToNumber) - 1
        : 0;
        setOutputPage(pageValue);
    };

    const handleSaveRecipe = async () => {
        try {
            const errors = {
                guide_distance:
                dataInputs && dataInputs?.guide_distance
                ? ""
                : "Guide Distance is required.",
                arm_position:
                dataInputs && dataInputs?.arm_position
                ? ""
                : "Arm Position is required.",
                pitch_distance:
                dataInputs && dataInputs?.pitch_distance
                ? ""
                : "Pitch Distance is required.",
                part_name:
                dataInputs &&
                dataInputs?.part_name &&
                /^[a-z0-9]+$/i.test(dataInputs?.part_name)
                ? ""
                : "Part Name is required and must be alphanumeric only.",
            };
            
            if (
                errors.guide_distance ||
                errors.arm_position ||
                errors.pitch_distance ||
                errors.part_name
            ) {
                setInputErrors(errors);
                return;
            }
            console.log(dataInputs, "dataInputs");
            
            if (dataPopUptitle === "Edit Recipe") {
                if (
                    dataInputs?.part_name === prevDataInputs?.part_name &&
                    dataInputs?.pitch_distance === prevDataInputs?.pitch_distance &&
                    dataInputs?.arm_position === prevDataInputs?.arm_position &&
                    dataInputs?.guide_distance === prevDataInputs?.guide_distance &&
                    JSON.stringify(dataInputs?.defects) === JSON.stringify(prevDataInputs?.defects)
                ) {
                    message.error("No changes made to recipe");
                    setDataPopUp(false);
                    return;
                }
                const finaldata = {
                    id: dataInputs.id,
                    part_name: dataInputs?.part_name,
                    guide_distance:
                    dataInputs?.guide_distance !== prevDataInputs?.guide_distance
                    ? dataInputs?.guide_distance
                    : undefined,
                    arm_position:
                    dataInputs?.arm_position !== prevDataInputs?.arm_position
                    ? dataInputs?.arm_position
                    : undefined,
                    pitch_distance:
                    dataInputs?.pitch_distance !== prevDataInputs?.pitch_distance
                    ? dataInputs?.pitch_distance
                    : undefined,
                    defects: JSON.stringify(dataInputs?.defects || []) !== JSON.stringify(prevDataInputs?.defects || []) ? JSON.stringify(dataInputs?.defects || []) : null
                };
                try {
                    const result = await UpdateRecipeApi(finaldata);
                    message.success(result?.data?.message || "Recipe updated");
                    await axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                        user: user.firstname,
                        activity_type: "Edit Recipe",
                        action: "Edited Recipe Details ",
                        description: `Edited recipe for part: ${dataInputs?.part_name} with ID: ${dataInputs.id} changed fields: ${Object.entries(finaldata).filter(([key, value]) => value !== undefined && key !== 'id').map(([key, value]) => `${key}=${value}`).join(', ')}`
                    })


                } catch (err) {
                    message.error(err.response?.data?.message || "Update failed");
                    return;
                }

                const finaluidata = {
                    part_name: dataInputs?.part_name,
                    guide_distance: dataInputs?.guide_distance,
                    arm_position: dataInputs?.arm_position,
                    pitch_distance: dataInputs?.pitch_distance,
                    defects:  dataInputs?.defects || []
                };
                setPartsList((prev) =>
                    prev.map((item) =>
                        item.id === dataInputs.id
                            ? { ...item, ...finaluidata }
                            : item
                )


        );
        setSelectedPart({
            ...finaluidata,
            id: dataInputs.id
        });

        setDataPopUp(false);
        if (!isConnected) {
            message.error("ROS not connected. Please try again.");
            return;
        }
        if (selectedPart) {
            publishRecipe(finaluidata);
            publishLoadImage(finaluidata?.part_name);
            message.success("Recipe reloaded successfully.");
            const timeoutId = setTimeout(() => {
                message.success("You can now start the inspection.");
                clearTimeout(timeoutId);
            }, 3200);
        }
            } 
    
            else {
                const result = await SaveRecipeApi(dataInputs);
                console.log("Result", result?.data)
                if (result?.data?.message) {
                    console.log("logeedd ", result?.data)
                    message.error(result.data.message);
                    return;
                }

                await axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                    user: user.firstname,
                    activity_type: "Add Recipe",
                    action: "Add Recipe Details ",
                    description: `Added new recipe for part: ${dataInputs?.part_name}`
                })
                message.success(result?.data);
                // Send data to ROS
                if (isConnected) {
                    publishLoadImage(dataInputs?.part_name);
                    console.log(`[ROS] Published live data: ${dataInputs?.part_name}`);
                    // setDataPopUp(false);
                } else {
                    console.log(
                        "ROS not connected. Could not publish inspection status."
                    );
                    message.error("Could not send signal to capture the master image.");
                }
                const refreshed = await GetPartsListApi();
                setPartsList(refreshed.data);

                setDataPopUp(false);
                setDataInputs(null);
            }

            setInputErrors({
                guide_distance: null,
                arm_position: null,
                pitch_distance: null,
                part_name: null,
            });
        } 
        
        catch (e) {
            console.log("Error occured", e);
            const backendMessage = e?.response?.data?.message;

            if (backendMessage) {
                message.error(backendMessage);
            } else {
                message.error("Something went wrong while saving recipe");
            }
            return;
        }
    };
    
    const handleDeleteRecipe = async (item) => {    
        console.log("Deleting item: ", item);
        try {
            
            await DeleteRecipeApi(item);
            message.success("Recipe Deleted Successfully")
            setPartsList((prev) =>
                prev.filter((p) => p.id !== item.id)
            );
            await axios.post(`${IP_ADDRESS}/api/config/post-activity-log`, {
                user: user.firstname,
                activity_type: "Delete Recipe",
                action: "Deleted Recipe Details ",
                description: `Deleted recipe for part: ${item?.part_name} with ID: ${item.id}`
            })
        } 
        catch (e) {
            console.log("Error occured", e);
        }
    };
        
    const handleSearchChange = (value) => {
        setSearchValue(value);
        setPage(0);
    };
        
    const filteredPartsList = useMemo(() => {
        if (!searchValue.trim()) return partsList;
            return partsList.filter((item) =>
                item.part_name
            ?.toString()
            .toLowerCase()
            .includes(searchValue.toLowerCase())
        );
    }, [searchValue, partsList]);

    const [pressedStatuses,setPressedStatuses] = useState({
        guide_home_pb_x6: false,
        arm_home_pb_x11: false,
        guide_fwd_pb: false,
        guide_rev_pb: false,
        conv_fwd_pb: false,
        conv_rev_pb: false
    });

    
    const handleLoadRecipe = () => {
        if (!isConnected || !selectedPart) {
            message.error("Recipe not loaded. ROS not connected. Please try again.");
            return;
        }

        publishRecipe(selectedPart);
        // publishLoadImage(selectedPart.part_name);

        socket.emit(
            "recipe_loaded",
            {
                variant_id: selectedPart.part_name,
                user: user.firstname
            }
        );
        setLoadedRecipePartName(selectedPart.part_name);

        message.success("Recipe loaded successfully.");
        setSelectedTab("1");

        setTimeout(() => {
            message.success("You can now start the inspection.");
        }, 1200);
    };


    const handleLogout = () => {
        if(inspectionStatus === "Start"){
            
            message.error("Please stop the inspection to LOGOUT");
            return;
        }
        
        logout();
        navigate("/login");
        
    };

    const getDefectDetectionInfo = (defect, inspectionResult) => {
        if (!inspectionResult?.defects || !defect) {
            return { detected: false, text: "Not detected" };
        }

        const normalizedLabel = defect.trim().toLowerCase();
        const defectKey = defectLabelToKeyMap[normalizedLabel];

        if (!defectKey) {
            console.warn("Unknown defect label:", defect);
            return { detected: false, text: "Not detected" };
        }

        const detected = inspectionResult.defects
            .map(d => d.toLowerCase())
            .includes(defectKey);

        return detected
            ? { detected: true, text: "Detected" }
            : { detected: false, text: "Not detected" };
    };


    useEffect(() => {
        const fetchFaults = async () => {
            try {
            setFaultLoading(true);
            const res = await fetch(`${IP_ADDRESS}/api/hmi/get-faultlogger`);
            const data = await res.json();
            setFaults(data || []);
            } catch (e) {
            console.error(e);
            } finally {
            setFaultLoading(false);
            }
        };

        fetchFaults();
    }, []);



    useEffect(() => {

        if (!selectedPart) return;

        const fetchLast24HrDetections = async () => {

            try{
                const res = await fetch(`${IP_ADDRESS}/api/inspection/get-last-24-hours-inspection-variant_id?variant_id=${selectedPart.part_name}`);
                const data = await res.json();
                setLast24Hr(data.data)
                console.log("Last 24 hrs inspections:", data);

                if(!res.ok){
                    throw new Error(data.message || "Failed to fetch detections");
                }
            } 
            catch(err){

                console.error("Fetch error:", err);
            }
        };
        fetchLast24HrDetections();
    }, [selectedPart]);

    // console.log("Last 24 hrs inspections state:", last24Hr);
    
    const defectArray = useMemo(() => {
        if (!inspectionResult || !Array.isArray(classLabels)) return [];

        return classLabels
            .filter(({ key }) =>
            inspectionResult.hasOwnProperty(key) &&
            inspectionResult.hasOwnProperty(`total_${key}`)
            )
            .map(({ key, value }) => ({
            class: key,
            label: value,
            okCount: inspectionResult[key] ?? 0,
            totalCount: inspectionResult[`total_${key}`] ?? 0
            }));
    }, [inspectionResult]);

    // console.log("Defect Array: ", defectArray);
    const leftTable = defectArray.slice(0, 4);
    const rightTable = defectArray.slice(4);
    
    const MAX_NG_ROWS = 10;

    const positionNgSummary = useMemo(() => {
        if (!inspectionResult?.position_checking) return [];

        const result = [];

        Object.entries(inspectionResult.position_checking).forEach(
            ([camKey, camData]) => {
                if (!camData?.bounding_boxes) return;

                Object.entries(camData.bounding_boxes).forEach(
                    ([defect, value]) => {
                        const ngCount = value?.ng?.length || 0;

                        if (ngCount > 0) {
                            result.push({
                                cam: camKey.replace("_", "-").toUpperCase(),
                                defect: defect.replace(/_/g, " "),
                                count: ngCount
                            });
                        }
                    }
                );
            }
        );

        // Sort: highest NG first
        result.sort((a, b) => b.count - a.count);

        return result;

    }, [inspectionResult]);


    
    const handleFaultPageChange = (action) => {
        setFaultPage((prev) => {
            const maxPage = Math.max(
            0,
            Math.ceil(faults.length / ITEMS_PER_PAGE) - 1
            );

            if (action === "prev") return Math.max(prev - 1, 0);
            if (action === "next") return Math.min(prev + 1, maxPage);
            if (typeof action === "number")
            return Math.min(Math.max(action, 0), maxPage);

            return prev;
        });
    };

    useEffect(() => {
        setPage(0);
    }, [filteredPartsList.length]);

    useEffect(() => {
        setFaultPage(0);
    }, [faults.length]);



    useEffect(() => {

        if(isConnected){

            const timer = setTimeout(() => setDelayPassed(true), 5000);
            return () => clearTimeout(timer);
        } 
        
        else {
            setDelayPassed(false);
        }
    }, [isConnected]);

    if (plc === "--" || plc.toLowerCase() === "disconnected") {
        return (
            <div className="inspection_main_cameras_not_connected">
            <p style={{ color: "red" }}>PLC not connected</p>
        </div>
        );
    }
    if (!isConnected) {
        return (
            <div
            className="inspection_main_cameras_not_connected"
            style={{ color: "#395dab" }}
            >
            Wait while ROS connects...
        </div>
        );
    }

    if (!delayPassed) {
        return (
            <div
            className="inspection_main_cameras_not_connected"
            style={{ color: "#395dab" }}
        >
            ROS connected. Waiting for System status...
        </div>
        );
    }

    
    const disconnected = cameraStatuses.filter((cam) => !cam?.status);
    const connected = cameraStatuses.filter((cam) => cam?.status);

    if (connected?.length != 9) {
        return (
            <div className="inspection_main_cameras_not_connected">
            {connected?.length > 0 && (
                <p style={{ color: "green" }}>
                 Connected: {connected?.map((cam) => cam.name).join(", ")}
            </p>
            )}
            {disconnected?.length > 0 && (
                <p style={{ color: "red" }}>
                Disconnected: {disconnected?.map((cam) => cam.name).join(", ")}
            </p>
            )}
        </div>
        );
    }

    

    console.log("Inspection Result: ", inspectionResult);
    console.log("Selected Part: ", selectedPart)
    console.log("Is Recipe Loaded: ", isRecipeLoaded)
    console.log("Images: ", images)

    return (
        <>

            <div>

                <Navbar handleFunc={handleGoBack} source="Inspection" />

                <div className="inspection-toggle" style={{ width: "100%" }}>
                    <Tabs
                    defaultActiveKey="1"
                    items={items}
                    activeKey={selectedTab}
                    onChange={handleTabChange}
                    style={{ width: "100%" }}
                    />
                </div>

                {selectedTab === "2" ? (
                    <div className="inspection_hmi_main" style={{ marginTop: "40px" }}>
                        <div className="inspection_main_parent_buttons">
                            <button
                            className="inspection_main_create_button"
                            onClick={() => {
                                setDataPopUp(true);
                                setDataPopUpTitle("NEW RECIPE CREATION");
                            }}
                            >
                            + New Recipe
                            </button>
                            <button
                            className="inspection_main_create_button"
                            onClick={() => handleScreenTypeChange("recipe")}
                            >
                            Recipe List
                            </button>
                            <button
                            className="inspection_main_create_button"
                            onClick={() => handleScreenTypeChange("manual_action_io")}
                            >
                            Manual Action I/O
                            </button>
                            <button
                            className="inspection_main_create_button"
                            onClick={() => handleScreenTypeChange("manual_action")}
                            >
                            Manual Action
                            </button>
                            <button
                                className="inspection_main_create_button"
                                onClick={() => handleScreenTypeChange("alarms")}
                                >
                                Alarms
                            </button>
                        </div>
                        <div className="inspection_main_line"></div>
                        {screenType === "recipe" ? (
                            <div className="inspection_main_body">
                            <p className="inspection_main_body_title">RECIPE LIST</p>
                            <div className="inspection_main_body_content">
                                <div className="inspection_main_body_content_left">
                                <SearchButton
                                    value={searchValue}
                                    handleChange={handleSearchChange}
                                />
                                <Table
                                    page={page}
                                    headers={parts_headers}
                                    data={filteredPartsList}
                                    title="Parts List"
                                    handleDelete={handleDeleteRecipe}
                                    handleEdit={handleOpenDataPopUp}
                                    selectedPart={selectedPart}
                                    setSelectedPart={setSelectedPart}
                                    loader={loader}
                                />
                                {filteredPartsList.length > 0 && (
                                    <Pagination
                                    handlePageChange={handlePageChange}
                                    page={page}
                                    data={filteredPartsList}
                                    />
                                )}
                                </div>
                                <div className="inspection_main_body_content_right">
                                <div className="inspection_main_body_content_right_top">
                                    <p className="inspection_main_body_content_right_title">
                                    PB
                                    </p>
                                    <div className="inspection_main_body_content_right_buttons">
                                    <button
                                        className="inspection_main_body_content_right_buttons_button"
                                        disabled={!selectedPart}
                                        onClick={handleLoadRecipe}
                                    >
                                        LOAD RECIPE
                                    </button>
                                    {/* <button className="inspection_main_body_content_right_buttons_button" disabled={!selectedPart} onClick={()=> {!selectedPart ? null : publishPBStatus("Guide Execute");publishRecipe(selectedPart)}}>GUIDE EXECUTE</button> */}
                                    {/* <button className="inspection_main_body_content_right_buttons_button" disabled={!selectedPart} onClick={()=> {!selectedPart ? null : publishPBStatus("Arm Execute");publishRecipe(selectedPart)}}>ARM EXECUTE</button> */}
                                    </div>
                                </div>
                                <button
                                    className="inspection_main_body_content_right_bottom_button"
                                    disabled={!selectedPart}
                                    onClick={() => {
                                        setSelectedPart(null);
                                        setLoadedRecipePartName(null);
                                    }}
                                >
                                    CLEAR SELECTION
                                </button>
                                </div>
                            </div>
                            </div>
                        ) : screenType === "manual_action_io" ? (
                            <div className="inspection_main_body">
                            <div className="hmi_main">
                                <div className="hmi_table">
                                <BoxHeader title="INPUT" />
                                <div className="popup_main_line"></div>
                                <Table
                                    title="Input"
                                    data={inputArray}
                                    source="HMI"
                                    page={inputPage}
                                />
                                {inputArray?.length > 0 && (
                                    <Pagination
                                    handlePageChange={handleInputPageChange}
                                    items_per_page={ITEMS_PER_PAGE}
                                    data={inputArray}
                                    page={inputPage}
                                    handleGoToNumberChange={handleInputGoToNumberChange}
                                    goToNumber={inputGoToNumber}
                                    handlePageChangeOnGoToNumberChange={
                                        handleInputPageChangeOnGoToNumberChange
                                    }
                                    />
                                )}
                                </div>
                                <div className="hmi_table">
                                <BoxHeader title="OUTPUT" />
                                <div className="popup_main_line"></div>
                                <Table
                                    title="Output"
                                    data={outputArray}
                                    source="HMI"
                                    page={outputPage}
                                />
                                {outputArray?.length > 0 && (
                                    <Pagination
                                    handlePageChange={handleOutputPageChange}
                                    items_per_page={ITEMS_PER_PAGE}
                                    data={outputArray}
                                    page={outputPage}
                                    handleGoToNumberChange={handleOutputGoToNumberChange}
                                    goToNumber={outputGoToNumber}
                                    handlePageChangeOnGoToNumberChange={
                                        handleOutputPageChangeOnGoToNumberChange
                                    }
                                    />
                                )}
                                </div>
                            </div>
                            </div>
                        ) : screenType === "alarms"?(
                            <div className="inspection_main_body_alarm" >

                                <div className="inspection_main_body_parent_alarm">

                                    <div className="inspection_alarm_main">

                                        {[
                                        ["heart_bypass", "Heart Bypass"],
                                        ["guide_servo_alarm_bypass", "Guide Servo Alarm Bypass"],
                                        ["conv_servo_alarm_bypass", "Conv Servo Alarm Bypass"],
                                        ["rej_cyl_fwd_timeout_error_bypass", "Rej Cyl Fwd Timeout Error Bypass"],
                                        ["rej_cyl_rev_timeout_error_bypass", "Rej Cyl Rev Timeout Error Bypass"],
                                        ["e_stop_1_bypass", "E-Stop 1 Bypass"],
                                        ["e_stop_2_bypass", "E-Stop 2 Bypass"],
                                        ["e_stop_3_bypass", "E-Stop 3 Bypass"],
                                        ].map(([key, label]) => (
                                        <div
                                            key={key}
                                            className={`inspection_alarm_main_content ${
                                            alarms[key] ? "active" : ""
                                            }`}
                                        >
                                            <p>{label}</p>
                                            <Switch
                                            checked={alarms[key]}
                                            onChange={(v) => handleAlarmChange(key, v)}
                                            checkedChildren="ON"
                                            unCheckedChildren="OFF"
                                            />
                                        </div>
                                        ))}

                                    </div>

                                    <div className="inspection_alarm_main">

                                        {[
                                        ["cv_inspection_done_timeout_bypass", "CV Inspection Done Timeout Bypass"],
                                        ["cv_result_timeout_bypass", "CV Result Timeout Bypass"],
                                        ["air_pressure_low_bypass", "Air Pressure Low Bypass"],
                                        ["ups_status_bypass", "UPS Status Bypass"],
                                        ["rh_door_alarm_bypass", "RH Door Alarm Bypass"],
                                        ["lh_door_alarm_bypass", "LH Door Alarm Bypass"],
                                        ["guide_lh_limit_alarm_bypass", "Guide LH Limit Alarm Bypass"],
                                        ["guide_rh_limit_alarm_bypass", "Guide RH Limit Alarm Bypass"],
                                        ].map(([key, label]) => (
                                        <div
                                            key={key}
                                            className={`inspection_alarm_main_content ${
                                            alarms[key] ? "active" : ""
                                            }`}
                                        >
                                            <p>{label}</p>
                                            <Switch
                                            checked={alarms[key]}
                                            onChange={(v) => handleAlarmChange(key, v)}
                                            checkedChildren="ON"
                                            unCheckedChildren="OFF"
                                            />
                                        </div>
                                        ))}

                                    </div>

                                </div>

                                <div className="inspection_main_body_content_alarm">
                                    
                                    <p className="inspection_main_body_title">
                                        FAULT LOGS
                                    </p>

                                    <FaultTable
                                        page={faultPage}
                                        headers={fault_headers}
                                        data={faults}
                                        loader={faultLoading}
                                    />

                                    {faults.length > 0 && (
                                       <Pagination
                                            page={faultPage}
                                            data={faults}
                                            handlePageChange={handleFaultPageChange}
                                        />

                                    )}

                                </div>



                            </div>
                        ):(
                           <div className="inspection_main_body">
                                <div className="hmi_main">
                                    <div className="hmi_manual_table" style={{minHeight:'330px'}}>
                                    <BoxHeader title="GUIDE" />
                                    <div className="popup_main_line"></div>
                                    <div className="hmi_manual_table_content">
                                        <Switch
                                        checkedChildren="POS"
                                        unCheckedChildren="JOG"
                                        value={guideSwitchType}
                                        onChange={(checked) => {
                                            setGuideSwitchType(checked);
                                            publishManualActionOutput({
                                            guide_switch: checked ? "POS" : "JOG",
                                            });
                                        }}
                                        className="hmi_manual_table_content_switch"
                                        />
                                        <div className="hmi_manual_table_content_buttons">
                                        {/* <button className="inspection_main_create_button" >{guideSwitchType ? "POS" : "JOG"} FWD</button>
                                        <button className="inspection_main_create_button"> {guideSwitchType ? "POS" : "JOG"} REV</button> */}
                                        {!guideSwitchType? <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.guide_fwd_pb ? 'green' : '#395dab'}}
                                            onMouseDown={() =>{
                                            publishManualActionOutput({ guide_fwd_pb: true })
                                            setPressedStatuses(prev => ({...prev, guide_fwd_pb: true}) )
                                            }
                                            }
                                            onMouseUp={() =>{
                                            publishManualActionOutput({ guide_fwd_pb: false })
                                            setPressedStatuses(prev => ({...prev, guide_fwd_pb: false}) )
                                            }
                                            }
                                        >
                                            JOG FWD
                                        </button> : null }
                                        {!guideSwitchType  ? <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.guide_rev_pb ? 'green' : '#395dab'}}
                                            onMouseDown={() =>{
                                            publishManualActionOutput({ guide_rev_pb: true })
                                            setPressedStatuses(prev => ({...prev, guide_rev_pb: true}) )
                                            }
                                            }
                                            onMouseUp={() =>{
                                            publishManualActionOutput({ guide_rev_pb: false })
                                            setPressedStatuses(prev => ({...prev, guide_rev_pb: false}))
                                            }
                                            }
                                        >
                                            JOG REV
                                        </button> : null }
                                        <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.guide_home_pb_x6 ? 'green' : '#395dab'}}
                                            onMouseDown={() =>{
                                            publishManualActionOutput({ guide_home_pb_x6: true })
                                            setPressedStatuses(prev => ({...prev, guide_home_pb_x6: true}))
                                            }
                                            }
                                            onMouseUp={() =>{
                                            publishManualActionOutput({ guide_home_pb_x6: false })
                                            setPressedStatuses(prev => ({...prev, guide_home_pb_x6: false}))
                                            }
                                            }
                                        >
                                            GUIDE HOME
                                        </button>
                                        </div>
                                    </div>
                                    { guideSwitchType ? <div className="hmi_manual_table_content_input">
                                        <p>POSITION(mm)</p>
                                        <input
                                        type="number"
                                        className="popup_main_body_inputs_input_field"
                                        style={{ width: "50%" }}
                                        value={manualActionOutputs?.guide_position}
                                        onChange={(e) =>
                                            setManualActionOutputs({
                                            guide_position: e.target.value,
                                            })
                                        }
                                        />
                                        <button
                                        className={`inspection_main_create_button ${
                                            manualActionOutputs?.guide_position
                                            ? ""
                                            : "inspection_main_create_button_disabled"
                                        }`}
                                        onClick={() =>
                                            publishManualActionOutput({
                                            guide_position_value:
                                                manualActionOutputs?.guide_position,
                                            })
                                        }
                                        >
                                        Execute
                                        </button>
                                    </div> : null }
                                    {guideSwitchType ? <div className="hmi_manual_table_content_input">
                                        <p>DISTANCE(mm) :</p>
                                        <div
                                        className="popup_main_body_inputs_input_field_div"
                                        style={{ width: "72%" }}
                                        >
                                        {manualActionInputs?.guide_distance || "--"}
                                        </div>
                                    </div> : null }
                                    {/* <div className="hmi_manual_table_content_input">
                                    <button className="inspection_main_create_button" onClick={()=> publishManualActionOutput({'guide_home': true })} >GUIDE HOME</button>
                                    </div> */}
                                    </div>
                                    <div className="hmi_manual_table" style={{minHeight:'330px'}}>
                                    <BoxHeader title="PITCH" />
                                    <div className="popup_main_line"></div>
                                    <div className="hmi_manual_table_content">
                                        <Switch
                                        checkedChildren="POS"
                                        unCheckedChildren="JOG"
                                        value={pitchSwitchType}
                                        onChange={(checked) => {
                                            setPitchSwitchType(checked);
                                            publishManualActionOutput({
                                            pitch_switch: checked ? "POS" : "JOG",
                                            });
                                        }}
                                        className="hmi_manual_table_content_switch"
                                        />
                                        <div className="hmi_manual_table_content_buttons">
                                        {/* <button className="inspection_main_create_button" >{pitchSwitchType ? "POS" : "JOG"} FWD</button>
                                        <button className="inspection_main_create_button"> {pitchSwitchType ? "POS" : "JOG"} REV</button> */}
                                        { !pitchSwitchType ? <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.conv_fwd_pb ? 'green' : '#395dab'}}
                                            onMouseDown={() =>{
                                            publishManualActionOutput({ conv_fwd_pb: true })
                                            setPressedStatuses(prev => ({...prev, conv_fwd_pb: true}))
                                            }
                                            }
                                            onMouseUp={() =>{
                                            publishManualActionOutput({ conv_fwd_pb: false })
                                            setPressedStatuses(prev => ({...prev, conv_fwd_pb: false}) )
                                            }
                                            }
                                        >
                                            JOG FWD
                                        </button> : null }
                                        { !pitchSwitchType ? <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.conv_rev_pb ? 'green' : '#395dab'}}
                                            onMouseDown={() =>{
                                            publishManualActionOutput({ conv_rev_pb: true })
                                            setPressedStatuses(prev => ({...prev, conv_rev_pb: true}))
                                            }
                                            }
                                            onMouseUp={() =>{
                                            publishManualActionOutput({ conv_rev_pb: false })
                                            setPressedStatuses(prev => ({...prev, conv_rev_pb: false}))
                                            }
                                            }
                                        >
                                            {" "}
                                            JOG REV
                                        </button> : null }
                                        </div>
                                    </div>
                                    {pitchSwitchType ? <div className="hmi_manual_table_content_input">
                                        <p>POSITION(mm)</p>
                                        <input
                                        type="number"
                                        className="popup_main_body_inputs_input_field"
                                        value={manualActionOutputs?.pitch_position}
                                        onChange={(e) =>
                                            setManualActionOutputs({
                                            pitch_position: e.target.value,
                                            })
                                        }
                                        style={{ width: "50%" }}
                                        />
                                        <button
                                        className={`inspection_main_create_button ${
                                            manualActionOutputs?.pitch_position
                                            ? ""
                                            : "inspection_main_create_button_disabled"
                                        }`}
                                        onClick={() =>
                                            publishManualActionOutput({
                                            pitch_position_value:
                                                manualActionOutputs?.pitch_position,
                                            })
                                        }
                                        >
                                        Execute
                                        </button>
                                    </div> : null }
                                    {pitchSwitchType ? <div className="hmi_manual_table_content_input">
                                        <p>DISTANCE(mm) :</p>
                                        <div
                                        className="popup_main_body_inputs_input_field_div"
                                        style={{ width: "72%" }}
                                        >
                                        {manualActionInputs?.pitch_distance || "--"}
                                        </div>
                                    </div> : null }
                                    </div>
                                    <div className="hmi_manual_table" style={{minHeight:'330px'}}>
                                    <BoxHeader title="ARM" />
                                    <div className="popup_main_line"></div>
                                    <div className="hmi_manual_table_content">
                                        {/* <Switch
                                        checkedChildren="POS"
                                        unCheckedChildren="JOG"
                                        onChange={(checked) => {
                                            setArmSwitchType(checked);
                                            publishManualActionOutput({
                                            arm_switch: checked ? "POS" : "JOG",
                                            });
                                        }}
                                        className="hmi_manual_table_content_switch"
                                        /> */}
                                        <div className="hmi_manual_table_content_buttons">
                                        {/* <button className="inspection_main_create_button" >{armSwitchType ? "POS" : "JOG"} CW</button>
                                        <button className="inspection_main_create_button"> {armSwitchType ? "POS" : "JOG"} CWC</button> */}
                                        {/* <button
                                            className="inspection_main_create_button"
                                            onMouseDown={() =>
                                            publishManualActionOutput({ arm_fwd_status: true })
                                            }
                                            onMouseUp={() =>
                                            publishManualActionOutput({ arm_fwd_status: false })
                                            }
                                        >
                                            JOG CW
                                        </button>
                                        <button
                                            className="inspection_main_create_button"
                                            onMouseDown={() =>
                                            publishManualActionOutput({ arm_rev_status: true })
                                            }
                                            onMouseUp={() =>
                                            publishManualActionOutput({ arm_rev_status: false })
                                            }
                                        >
                                            {" "}
                                            JOG CWC
                                        </button> */}
                                        {/* <div className="hmi_manual_table_content_input"> */}
                                        <button
                                            className="inspection_main_create_button"
                                            style={{backgroundColor: pressedStatuses.arm_home_pb_x11 ? 'green' : '#395dab'}}
                                            onMouseDown={() => {
                                            publishManualActionOutput({ arm_home_pb_x11: true })
                                            setPressedStatuses(prev => ({...prev, arm_home_pb_x11: true}))
                                            }
                                            }
                                            onMouseUp={() => {
                                            publishManualActionOutput({ arm_home_pb_x11: false })
                                            setPressedStatuses(prev => ({...prev, arm_home_pb_x11: false}))
                                            }
                                            }
                                        >
                                            ARM HOME
                                        </button>
                                        {/* </div> */}
                                        </div>
                                    </div>
                                    <div className="hmi_manual_table_content_input">
                                        <p>POSITION(deg)</p>
                                        <input
                                        type="number"
                                        className="popup_main_body_inputs_input_field"
                                        value={manualActionOutputs?.arm_position}
                                        onChange={(e) =>
                                            setManualActionOutputs({ arm_position: e.target.value })
                                        }
                                        style={{ width: "50%" }}
                                        />
                                        <button
                                        className={`inspection_main_create_button ${
                                            manualActionOutputs?.arm_position
                                            ? ""
                                            : "inspection_main_create_button_disabled"
                                        }`}
                                        onClick={() =>
                                            publishManualActionOutput({
                                            arm_position_value: manualActionOutputs?.arm_position,
                                            })
                                        }
                                        >
                                        Execute
                                        </button>
                                    </div>
                                    <div className="hmi_manual_table_content_input">
                                        <p>ANGLE(deg) :</p>
                                        <div
                                        className="popup_main_body_inputs_input_field_div"
                                        style={{ width: "72%" }}
                                        >
                                        {manualActionInputs?.arm_position || "--"}
                                        </div>
                                    </div>
                                    {/* <div className="hmi_manual_table_content_input">
                                    <button className="inspection_main_create_button" onClick={()=> publishManualActionOutput({'arm_home': true })}  >ARM HOME</button>
                                    </div> */}
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                ) : (
                    <div className="inspection_main">

                        <div className="inspection_main_parent_div">
                            <div className="inspection_main_cams">

                                {[1,2,3,4,5,6,7,8,9].map((cam) => (
                                    <div
                                        key={cam}
                                        onClick={() => {
                                            setActiveCamera(cam);
                                            setModalOpen(true);
                                        }}
                                        className="inspection_main_cam cursor-pointer"
                                        style={{
                                            backgroundColor:
                                                inspectionResult?.camera_results?.[`camera_${cam}`]?.status === 1 &&
                                                (inspectionResult?.position_checking?.[`cam_${cam}`]?.unpredicted_classes?.length ?? 0) === 0
                                                    ? "rgba(170,220,200,0.6)"
                                                    : inspectionResult?.camera_results?.[`camera_${cam}`]?.status === 0 ||
                                                    (inspectionResult?.position_checking?.[`cam_${cam}`]?.unpredicted_classes?.length ?? 0) > 0
                                                    ? "rgba(255,180,170,0.6)"
                                                    : null,
                                        }}
                                    >
                                        <p>CAM-{cam}</p>

                                        <div className="inspection_cam_wrapper">
                                            {images?.[`camera_${cam}`] ? (
                                                <img
                                                    src={`${baseURL}/api/inspectionimage/${encodeURIComponent(images[`camera_${cam}`])}`}
                                                    onLoad={() => (imageGateRef.current[`camera_${cam}`] = false)}
                                                    onError={() => (imageGateRef.current[`camera_${cam}`] = false)}
                                                    className="inspection_cam_image"
                                                />
                                                  
                                            ) : (
                                                <div className="inspection_main_cam_no_image">
                                                    <img src={defualt_camera_icon} alt="Default Camera" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}

                            </div>
                        </div>

                        <div className="inspection_main_status">
                            <div className="inspection_main_status_child">
                                <button
                                    type="button"
                                    className={
                                    inspectionStatus === "Start"
                                        ? "inspection_main_status_button_on"
                                        : "inspection_main_status_button_off"
                                    }
                                    onClick={handleInspectionStatus}
                                    id="inspection_main_status_button"
                                >
                                    {inspectionStatus === "Start"
                                    ? "Stop Inspection"
                                    : "Start Inspection"}
                                </button>
                                <div className="inspection_main_status_metadata">
                                    <Card
                                    title="Part Name"
                                    value={loadedRecipePartName|| "--"}
                                    parentClassName="inspection_main_status_metadata_item"
                                    childClassName="inspection_main_status_metadata_item_head"
                                    childClassName2="inspection_main_status_metadata_item_text"
                                    />

                                    {/* AGGREGATED DEFECT COUNTS TABLE */}



                                    {/* <Card
                                    title="Pitch Distance"
                                    value={selectedPart?.pitch_distance || "--"}
                                    parentClassName="inspection_main_status_metadata_item"
                                    childClassName="inspection_main_status_metadata_item_head"
                                    childClassName2="inspection_main_status_metadata_item_text"
                                    />
                                    <Card
                                    title="Arm Position"
                                    value={selectedPart?.arm_position || "--"}
                                    parentClassName="inspection_main_status_metadata_item"
                                    childClassName="inspection_main_status_metadata_item_head"
                                    childClassName2="inspection_main_status_metadata_item_text"
                                    />
                                    <Card
                                    title="Guide Distance"
                                    value={selectedPart?.guide_distance || "--"}
                                    parentClassName="inspection_main_status_metadata_item"
                                    childClassName="inspection_main_status_metadata_item_head"
                                    childClassName2="inspection_main_status_metadata_item_text"
                                    /> */}


                                    
                                    
                                    {/* <button
                                    type="button"
                                    className="inspection_main_status_metadata_edit_button"
                                    disabled={inspectionStatus === "Start" || !selectedPart}
                                    onClick={handleOpenDataPopUp}
                                    style={{
                                        backgroundColor:
                                        inspectionStatus === "Start" || !selectedPart
                                            ? "#ccc"
                                            : null,
                                    }}
                                    >
                                    <p>Edit Recipe</p>
                                    <EditSvg />
                                    </button> */}
                                    <button
                                    type="button"
                                    className="inspection_main_status_metadata_edit_button"
                                    disabled={inspectionStatus === "Start"}
                                    onClick={() => handleTabChange("2")}
                                    style={{
                                        backgroundColor:
                                        inspectionStatus === "Start" ? "#ccc" : null,
                                    }}
                                    >
                                    <p>View Recipe List</p>
                                    <ListSvg />
                                    </button>
                                </div>
                                <div
                                    className={`inspection_main_status_result${
                                        inspectionResult?.result === 1
                                        ? " background_ok"
                                        : inspectionResult?.result === 0
                                        ? " background_ng"
                                        : " background_white"
                                    }`}
                                    >
                                    <Card
                                        title="Inspection Result"
                                        value={
                                        inspectionResult?.result === 1
                                            ? "OK"
                                            : inspectionResult?.result === 0
                                            ? "NG"
                                            : inspectionResult?.result === 2
                                            ? "FOK"
                                            : "--"
                                        }
                                        parentClassName="inspection_main_status_result_item"
                                    />
                                </div>

                                <button
                                    disabled={
                                        !inspectionResult?.inspection_id ||
                                        inspectionResult?.result === 2 || inspectionResult?.result === 1
                                    }
                                    onClick={handleForceOk}
                                    className="mt-2 px-3 py-1 text-sm rounded-md bg-orange-500 text-white hover:bg-orange-600 disabled:bg-gray-300"
                                    >
                                    FOK
                                </button>                          


                            {/* <div className="inspection_main_hardware_status" style={{gap:'12px'}}>
                            <p className="inspection_main_hardware_status_head" >Live Inspection Details</p>
                            <Card
                                title="No of pleats"
                                value={inspectionResult?.category_count ? Object.values(inspectionResult.category_count).reduce((a, b) => a + b, 0) : 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                                // childClassName2="success_color_text"
                            />
                            <Card
                                title="Level 0"
                                value={inspectionResult?.category_count?.['0'] || 0}
                                parentClassName="inspection_main_hardware_status_item background_level0"
                                childClassName="inspection_main_hardware_status_item_title level0_text"
                                childClassName2="level0_text"
                            />
                            <Card
                                title="Level 1"
                                value={inspectionResult?.category_count?.['1'] || 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title level1_text"
                                childClassName2="level1_text"
                            />
                            <Card
                                title="Level 2"
                                value={inspectionResult?.category_count?.['2'] || 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title level2_text"
                                childClassName2="level2_text"
                            />
                            <Card
                                title="Level 3"
                                value={inspectionResult?.category_count?.['3'] || 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title level3_text"
                                childClassName2="level3_text"
                            />
                            <Card
                                title="Level 4"
                                value={inspectionResult?.category_count?.['4'] || 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title level4_text"
                                childClassName2="level4_text"
                            />
                            <Card
                                title="GA"
                                value={inspectionResult?.category_count?.['5'] || 0}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title levelga_text"
                                childClassName2="levelga_text"
                            />
                            </div> */}
                            <Card
                                title="Machine State"
                                value={machineState || "--"}
                                parentClassName="inspection_main_machine_state"
                            />

                            
                            {loadedRecipePartName && (

                                <div className="bg-gray-100 rounded-md p-4 gap-5 flex flex-col ">

                                    <div className="w-full mt-2">

                                        <div className="grid grid-cols-2 gap-6 w-full">

                                            <div className="w-full ">
                                                <table className="w-full border border-gray-300 rounded-lg text-left">
                                            
                                                    <tbody>
                                                    {leftTable.map((item, i) => (
                                                        <tr key={i} className="bg-gray-200">
                                                        <td className="px-4 py-2 text-sm text-gray-700 capitalize">
                                                            {item.class.replace("_", " ")}
                                                        </td>
                                                        <td className="px-4 py-2 text-sm text-gray-800">{item.okCount}/{item.totalCount}</td>
                                                        </tr>
                                                    ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                            <div className="w-full rounded-md">
                                                <table className="w-full border border-gray-300 rounded-lg text-left">
                                                    
                                                    <tbody>
                                                    {rightTable.map((item, i) => (
                                                        <tr key={i} className="bg-gray-200">
                                                        <td className="px-4 py-2 text-sm text-gray-700 capitalize">
                                                            {item.class.replace("_", " ")}
                                                        </td>
                                                        <td className="px-4 py-2 text-sm text-gray-800">{item.okCount}/{item.totalCount}</td>
                                                        </tr>
                                                    ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                        </div>

                                    </div>
                                                    
                                    <div>
                                        {selectedPart.defects?.length > 0 ? (
                                            <Popover
                                                placement="right"
                                                title="Defects List"
                                                content={
                                                <div>
                                                    {selectedPart.defects.map((defect, index) => {
                                                    const { detected, text } =
                                                        getDefectDetectionInfo(defect, inspectionResult);

                                                    return (
                                                        <p key={index}>
                                                        {index + 1}. {defect} {" "}
                                                        {detected ? (
                                                            <b>{text}</b>
                                                        ) : (
                                                            <span style={{ color: "gray" }}>{text}</span>
                                                        )}
                                                        </p>
                                                    );
                                                    })}
                                                </div>
                                                }
                                                trigger="hover"
                                            >
                                                <p
                                                style={{
                                                    color: "#395DAB",
                                                    fontWeight: 700,
                                                    marginTop: 5,
                                                    textDecoration: "underline",
                                                    cursor: "pointer",
                                                }}
                                                >
                                                View Defects List
                                                </p>
                                            </Popover>
                                            ) : (
                                            <p
                                                style={{
                                                color: "#FF7252",
                                                fontWeight: 600,
                                                marginTop: 5,
                                                }}
                                            >
                                                No Defects created
                                            </p>
                                        )}
                                        
                                    </div>
                                    
                                    {positionNgSummary?.length > 0 && (

                                        <div className="w-full bg-gray-100 rounded-md ">

                                            <div className="flex justify-between items-center mb-3">
                                                <p className="font-semibold text-gray-700">
                                                    Position Checking NG Summary
                                                </p>

                                                {positionNgSummary.length > MAX_NG_ROWS && (
                                                    <button
                                                        onClick={() => setShowAllPositionNG(prev => !prev)}
                                                        className="text-sm text-blue-600 underline"
                                                    >
                                                        {showAllPositionNG ? "View Less" : "View More"}
                                                    </button>
                                                )}
                                            </div>


                                            <div
                                                style={{
                                                    maxHeight: showAllPositionNG ? "300px" : "220px",
                                                    overflowY: "auto"
                                                }}
                                            >
                                                <table className="w-full border border-gray-300 rounded-md text-sm">

                                                    <thead className="bg-gray-200 sticky top-0">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left">Camera</th>
                                                            <th className="px-3 py-2 text-left">Defect</th>
                                                            <th className="px-3 py-2 text-left">NG Count</th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {(showAllPositionNG
                                                            ? positionNgSummary
                                                            : positionNgSummary.slice(0, MAX_NG_ROWS)
                                                        ).map((item, index) => (
                                                            <tr key={index} className="border-t bg-white">
                                                                <td className="px-3 py-2">{item.cam}</td>
                                                                <td className="px-3 py-2 capitalize">{item.defect}</td>
                                                                <td className="px-3 py-2 text-red-600 font-semibold">
                                                                    {item.count}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>

                                                </table>
                                            </div>
                                        </div>
                                    )}



                                </div>

                            )}

                            <div className="counts-inspection bg-gray-100 p-2 rounded-md flex flex-row items-center  h-12 gap-5">
                                <div className="flex justify-start gap-2 border-b pb-1">
                                    <span>Total:</span>
                                    <span className="font-semibold">{last24Hr.total_count}</span>
                                </div>
                                <div className="flex justify-start gap-2 border-b pb-1">
                                    <span>OK:</span>
                                    <span className="font-semibold">{last24Hr.ok_count}</span>
                                </div>
                                <div className="flex justify-start gap-2 border-b pb-1">
                                    <span>NG:</span>
                                    <span className="font-semibold">{last24Hr.ng_count}</span>
                                </div>
                                <div className="flex justify-start gap-2 border-b pb-1">
                                    <span>FOK:</span>
                                    <span className="font-semibold">{last24Hr.fok_count}</span>
                                </div>
                                <div className="flex justify-start gap-2 border-b pb-1">
                                    <span>FNG:</span>
                                    <span className="font-semibold">{last24Hr.fng_count}</span>
                                </div>
                            </div>

                            <div className="inspection_main_hardware_status">
                                <p className="inspection_main_hardware_status_head">Status</p>
                                <Card
                                title="PLC"
                                value="Connected"
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                                childClassName2="success_color_text"
                                />
                                <Card
                                title="Pressure"
                                value={pressure || "--"}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                                />
                                <Card
                                title="Camera Status"
                                value="All Connected"
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                                childClassName2="success_color_text"
                                />
                                <Card
                                title="Power"
                                value={power || "--"}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                                />
                                {/* <Card
                                title="LIT"
                                value={pastInspections?.lit?.date || '--'}
                                parentClassName="inspection_main_hardware_status_item"
                                childClassName="inspection_main_hardware_status_item_title"
                            /> */}
                            </div>
                            </div>
                            <SignoutButton
                            handleFunc={handleLogout}
                            title={user?.firstname}
                            />
                        </div>

                    </div>
                )}


                <Popup
                    popUp={dataPopUp}
                    setPopUp={setDataPopUp}
                    inputData={dataInputs}
                    title={dataPopUptitle}
                    message={dataPopUpMessage}
                    handleKeyChange={handleSelectChange}
                    handleClear={handleClear}
                    handleLoad={handleSaveRecipe}
                    handleCancel={handleCancel}
                    inputErrors={inputErrors}
                    // handleAddInput={handleAddInput}
                    // handleDeleteInput={handleDeleteInput}
                />
                {dataPopUp && <div className="popup_overlay" />}


                <ZoomableImageWithBoundingBoxes
                    open={modalOpen}
                    onClose={() => setModalOpen(false)}
                    imageSrc={`${baseURL}/api/inspectionimage/${encodeURIComponent(images?.[`camera_${activeCamera}`])}`}
                    parts={classLabels}
                    boundingBoxes={inspectionResult?.bounding_boxes?.[`cam_${activeCamera}`]}
                    positionBoxes={inspectionResult?.position_checking?.[`cam_${activeCamera}`]?.bounding_boxes}
                />

            </div>

        </>
    );
}

export default Inspection;