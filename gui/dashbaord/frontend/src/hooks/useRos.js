import {  useEffect, useRef, useState } from 'react';
import 'roslib/build/roslib';
import { HMI_DATA } from '../utils/initialData';
import { SaveFaultLoggerApi } from '../services/inspectionService';
import { base64ToBlob } from '../utils/utilsFunctions';
import { socket } from '../configs/socketConfig';

export default function useROS({url = 'ws://localhost:9090', maxRetries = 5,baseRetryDelay = 3000} = {}) {

    const rosRef = useRef(null);
    const retryCount = useRef(0);
    const reconnectTimeout = useRef(null);
    let alreadySubscribed = useRef(false);
    const topicsRef = useRef([]);
    const imageGateRef = useRef({
        camera_1: false,
        camera_2: false,
        camera_3: false,
        camera_4: false,
        camera_5: false,
        camera_6: false,
        camera_7: false,
        camera_8: false,
        camera_9: false
    });


    const [images, setImages] = useState({ camera_1: null, camera_2: null, camera_3: null, camera_4: null, camera_5: null, camera_6: null, camera_7: null, camera_8: null, camera_9:null});
    const [inspectionResult, setInspectionResult] = useState(null);
    const [machineState, setMachineState] = useState('--');
    const [plc, setPlc] = useState('--');
    const [pressure, setPressure] = useState('--');
    const [cameraStatus1, setCameraStatus1] = useState(false);
    const [cameraStatus2, setCameraStatus2] = useState(false);
    const [cameraStatus3, setCameraStatus3] = useState(false);
    const [cameraStatus4, setCameraStatus4] = useState(false);
    const [cameraStatus5, setCameraStatus5] = useState(false);
    const [cameraStatus6, setCameraStatus6] = useState(false);
    const [cameraStatus7, setCameraStatus7] = useState(false);
    const [cameraStatus8, setCameraStatus8] = useState(false);
    const [cameraStatus9, setCameraStatus9] = useState(false);
    const [power, setPower] = useState('--');
    const [io, setIo] = useState({});
    const [manualActionInputs,setManualActionInputs] = useState({})
    const [popupData,setPopupData] = useState(null)
    const [isConnected, setIsConnected] = useState(false);



    const connectToROS = () => {
        if (!window.ROSLIB) {
            console.error('ROSLIB not available on window');
            return;
        }

        if (rosRef.current?.isConnected) {
        console.log('[ROS] Already connected');
        return;
        }

        if (retryCount.current >= maxRetries) {
        console.error(`[ROS] Max retries reached (${maxRetries}). Stopping attempts.`);
        setIsConnected(false);
        return;
        }

        const ros = new window.ROSLIB.Ros({ url });

        ros.on('connection', () => {
            // console.log('[ROS] Connected');
            retryCount.current = 0;
            rosRef.current = ros;
            setIsConnected(true);
            subscribeToTopics(ros);
        });

        ros.on('error', (err) => {
        console.error('[ROS] Error:', err);
        });

        ros.on('close', () => {
            setIsConnected(false);
            retryCount.current += 1;
            alreadySubscribed.current = false;
            const delay = Math.min(baseRetryDelay * 2 ** (retryCount.current - 1), 30000);
            console.warn(`[ROS] Connection closed. Retrying (${retryCount.current}/${maxRetries}) in ${delay / 1000}s...`);
            reconnectTimeout.current = setTimeout(connectToROS, delay);
        });
    };

    const subscribeToTopics = (ros) => {
        
        if (alreadySubscribed.current) return;
        alreadySubscribed.current = true;

        const makeTopic = (config, handler) => {
            const topic = new window.ROSLIB.Topic({ ros, ...config });
            topic.subscribe(handler);
            topicsRef.current.push(topic);
        };

        ['camera_1','camera_2','camera_3','camera_4','camera_5','camera_6','camera_7','camera_8','camera_9']
        .forEach((cam) => {
            
            makeTopic(
                { name: `/inference/${cam}/rawImage`, messageType: 'std_msgs/String' },
                (msg) => {
            // console.log(msg?.data,"inferenced img");

                    if (imageGateRef.current[cam]) return;

                    imageGateRef.current[cam] = true;

                    setImages((prev) => ({
                        ...prev,
                        [cam]: msg?.data,   
                    }));

                    // setTimeout(() => {
                    //     imageGateRef.current[cam] = false;
                    // }, 5000);
                }
            );
        });


        // makeTopic({ name: '/inspection_result', messageType: 'std_msgs/String' }, (msg) => {
        //     try {
        //         // console.log("Received inspection result:", msg?.data);
        //         setInspectionResult(JSON.parse(msg?.data));
        //     } catch (e) {
        //         console.error('Invalid JSON in /inspection_result:', e);
        //     }
        // });

        makeTopic({ name: '/io_status', messageType: 'std_msgs/String' }, (msg) => {
            try {
            setIo(JSON.parse(msg?.data));
            } catch (e) {
                console.error('Invalid JSON in /io_status:', e);
            }
        });

        makeTopic({ name: '/manual_action_inputs', messageType: 'std_msgs/String' }, (msg) => {
            try {
            setManualActionInputs(JSON.parse(msg?.data));
            } catch (e) {
                console.error('Invalid JSON in /io_status:', e);
            }   
        });

        makeTopic({ name: '/system/machine_state', messageType: 'std_msgs/String' }, (msg) => {
            setMachineState(msg?.data);
        });

        makeTopic({ name: '/plc/status', messageType: 'std_msgs/String' }, (msg) => {
            setPlc(msg?.data);
        });

        makeTopic({ name: '/pressure/status', messageType: 'std_msgs/String' }, (msg) => {
            setPressure(msg?.data);
        });

        makeTopic({ name: '/camera_1/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus1(msg?.data);
        });

        makeTopic({ name: '/camera_2/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus2(msg?.data);
        });

        makeTopic({ name: '/camera_3/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus3(msg?.data);
        });

        makeTopic({ name: '/camera_4/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus4(msg?.data);
        });

        makeTopic({ name: '/camera_5/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus5(msg?.data);
        });

        makeTopic({ name: '/camera_6/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus6(msg?.data);
        });


        makeTopic({ name: '/camera_7/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus7(msg?.data);
        });

        makeTopic({ name: '/camera_8/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus8(msg?.data);
        });

        makeTopic({ name: '/camera_9/health', messageType: 'std_msgs/Bool' }, (msg) => {
            setCameraStatus9(msg?.data);
        });

        makeTopic({ name: '/power/status', messageType: 'std_msgs/String' }, (msg) => {
            setPower(msg?.data);
        });

        makeTopic({ name: '/error/logs', messageType: 'std_msgs/String' }, async(msg) => {
            try {
                const res = JSON.parse(msg?.data);
                setPopupData({ title: 'Error', data: res });
                // await SaveFaultLoggerApi(res);
            } 
            
            catch (e) {
                console.error('Invalid JSON in /error:', e);
            }
        });

    };


    const publishToTopic = (topicName, messageType, data) => {
        console.log("Value: ", data)

        const topic = new window.ROSLIB.Topic({
        ros: rosRef.current,
        name: topicName,
        messageType,
        });

        const msg = typeof data === 'object'
        ? new window.ROSLIB.Message({ data: JSON.stringify(data) })
        : new window.ROSLIB.Message({ data });

        topic.publish(msg);

        console.log(`[ROS] Published to ${topicName}:`, data);
    };

    useEffect(() => {

        socket.on(
            "inspection_result",
            setInspectionResult
        );

        return () => {

            socket.off(
                "inspection_result",
                setInspectionResult
            );
        };

    }, []);

    useEffect(() => {
        connectToROS();

        return () => {
            topicsRef.current.forEach((t) => t.unsubscribe());
            topicsRef.current = [];

            if (rosRef.current) {
            rosRef.current.close();
            rosRef.current = null;
            }

            imageGateRef.current = {
            camera_1: false,
            camera_2: false,
            camera_3: false,
            camera_4: false,
            camera_5: false,
            camera_6: false,
            camera_7: false,
            camera_8: false,
            camera_9: false
            };

            clearTimeout(reconnectTimeout.current);
        };
    }, []);


    return {
        isConnected,
        imageGateRef,
        images,
        inspectionResult,
        setImages,
        setInspectionResult,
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
        io,
        popupData,
        manualActionInputs,
        // publishPBStatus: (val) => publishToTopic('/pb_status', 'std_msgs/String', val),
        publishStartStop: (val) => publishToTopic('/inspection/start', 'std_msgs/String', val),
        publishLoadImage: (val) => publishToTopic('/master_image', 'std_msgs/String', val),
        publishRecipe: (val) => publishToTopic('/part/master/info', 'std_msgs/String', val),
        publishGuideValue: (val) => publishToTopic('/gui/set/guide_value', 'std_msgs/String', val),
        publishGuideHome: (val) => publishToTopic('/gui/guide_home', 'std_msgs/Bool', val),
        publishArmValue: (val) => publishToTopic('//gui/set/arm_value', 'std_msgs/String', val),
        publishArmHome: (val) => publishToTopic('/gui/arm_home', 'std_msgs/Bool', val),
        publishPitchValue: (val) => publishToTopic('/gui/pitch_value', 'std_msgs/String', val),
        publishOutput: (val) => publishToTopic('/output_signal', 'std_msgs/String', val),
        publishManualActionOutput: (val) => publishToTopic('/manual_action_outputs', 'std_msgs/String', val),
        publishAlarmStatus: (val) => publishToTopic('/alarm_status', 'std_msgs/String', val),
        publishFOKStatus: (val) => publishToTopic('/fok_status', 'std_msgs/Bool', val)
    
    }

  
}
