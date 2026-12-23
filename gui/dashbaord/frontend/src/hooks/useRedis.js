import { useState, useEffect } from "react";
import useWebSocket from "react-use-websocket";

export default function useRedis() {
  const [status,setStatus] = useState(["-","-","-","-"]);
  const [alarmHistory,setAlarmHistory] = useState([])
  const [robotOutput,setrobotOutput] = useState([])
  const [robotInput,setrobotInput] = useState([])
  const [lhFieldInput,setLHFieldInput] = useState([])
  const [lhFieldOutput,setLHFieldOutput] = useState([])
  const [rhFieldInput,setRHFieldInput] = useState([])
  const [rhFieldOutput,setRHFieldOutput] = useState([])
  const [panelInput,setPanelInput] = useState([])
  const [panelOutput,setPanelOutput] = useState([])
  const [rhClamp2Output,setRHClamp2Output] = useState([])
  const [lhClamp2Output,setLHClamp2Output] = useState([])
  const [rhClamp1Output,setRHClamp1Output] = useState([])
  const [lhClamp1Output,setLHClamp1Output] = useState([])
  const [lhClamp1RSSW,setLHClamp1RSSW] = useState([])
  const [lhClamp2RSSW,setLHClamp2RSSW] = useState([])
  const [rhClamp1RSSW,setRHClamp1RSSW] = useState([])
  const [rhClamp2RSSW,setRHClamp2RSSW] = useState([])
  const [lhJobCount,setLHJobCount] = useState(0)
  const [rhJobCount,setRHJobCount] = useState(0)
  const [lhCycletime,setLHCycletime] = useState("--")
  const [rhCycletime,setRHCycletime] = useState("--")
  const [systemStatus,setSystemStatus] = useState("")
  const [lhStatus,setLHStatus] = useState("")
  const [rhStatus,setRHStatus] = useState("")
  const [lhRunningStatus,setLHRunningStatus] = useState("")
  const [rhRunningStatus,setRHRunningStatus] = useState("")

  // Always point to your backend WebSocket bridge (Redis <-> WS)
  const url = `ws://${window.location.hostname}:5000`;

  const { lastMessage, sendMessage, readyState } = useWebSocket(url, {
    onOpen: () => {
      console.log("[WS] Connection opened.");
    },
    onClose: () => {
      console.log("[WS] Connection closed.");
    },
    onError: (event) => console.error("[WS] Error:", event),
    shouldReconnect: () => true, // auto-reconnect
    reconnectAttempts: 10,
    reconnectInterval: 2000,
  });

  // Handle incoming messages
  useEffect(() => {
    if (lastMessage !== null) {
      try {
        const data = JSON.parse(lastMessage.data);

        if (data?.status) {
          setStatus(JSON.parse(data?.status));
        }
        if (data?.alarm_history) {
          setAlarmHistory((prev) => [...prev, JSON.parse(data?.alarm_history)]);
        }
        if (data?.robot_output) {
          setrobotOutput((prev) => [...prev, JSON.parse(data?.robot_output)]);
        }
        if (data?.robot_input) {
          setrobotInput((prev) => [...prev, JSON.parse(data?.robot_input)]);
        }
        if (data?.lh_field_input) {
          setLHFieldInput((prev) => [...prev, JSON.parse(data?.lh_field_input)]);
        }
        if (data?.lh_field_output) {
          setLHFieldOutput((prev) => [...prev, JSON.parse(data?.lh_field_output)]);
        }
        if (data?.rh_field_input) {
          setRHFieldInput((prev) => [...prev, JSON.parse(data?.rh_field_input)]);
        }
        if (data?.rh_field_output) {
          setRHFieldOutput((prev) => [...prev, JSON.parse(data?.rh_field_output)]);
        }
        if (data?.panel_input) {
          setPanelInput((prev) => [...prev, JSON.parse(data?.panel_input)]);
        }
        if (data?.panel_output) {
          setPanelOutput((prev) => [...prev, JSON.parse(data?.panel_output)]);
        }
        if (data?.lh_clamp2_output) {
          setLHClamp2Output((prev) => [...prev, JSON.parse(data?.lh_clamp2_output)]);
        }
        if (data?.rh_clamp2_output) {
          setRHClamp2Output((prev) => [...prev, JSON.parse(data?.rh_clamp2_output)]);
        }
        if (data?.rh_clamp1_output) {
          setRHClamp1Output((prev) => [...prev, JSON.parse(data?.rh_clamp1_output)]);
        }
        if (data?.lh_clamp1_output) {
          setLHClamp1Output((prev) => [...prev, JSON.parse(data?.lh_clamp1_output)]);
        }
        if (data?.lh_clamp1_rssw) {
          setLHClamp1RSSW((prev) => [...prev, JSON.parse(data?.lh_clamp1_rssw)]);
        }
        if (data?.lh_clamp2_rssw) {
          setLHClamp2RSSW((prev) => [...prev, JSON.parse(data?.lh_clamp2_rssw)]);
        }
        if (data?.rh_clamp1_rssw) {
          setRHClamp1RSSW((prev) => [...prev, JSON.parse(data?.rh_clamp1_rssw)]);
        }
        if (data?.rh_clamp2_rssw) {
          setRHClamp2RSSW((prev) => [...prev, JSON.parse(data?.rh_clamp2_rssw)]);
        }
        if (data?.lh_job_count) {
          setLHJobCount(JSON.parse(data?.lh_job_count));
        }
        if (data?.rh_job_count) {
          setRHJobCount(JSON.parse(data?.rh_job_count));
        }
        if (data?.lh_cycletime) {
          setLHCycletime(JSON.parse(data?.lh_cycletime));
        }
        if (data?.rh_cycletime) {
          setRHCycletime(JSON.parse(data?.rh_cycletime));
        }
        if (data?.system_status) {
          setSystemStatus(JSON.parse(data?.system_status));
        }
        if (data?.lh_status) {
          setLHStatus(JSON.parse(data?.lh_status));
        }
        if (data?.rh_status) {
          setRHStatus(JSON.parse(data?.rh_status));
        }
        if (data?.lh_running_status) {
          setLHRunningStatus(JSON.parse(data?.lh_running_status));
        }
        if (data?.rh_running_status) {
          setRHRunningStatus(JSON.parse(data?.rh_running_status));
        }
      } catch (err) {
        console.error("Invalid WS message:", err);
      }
    }
  }, [lastMessage]);

  // Monitor ready state
  useEffect(() => {
    if (readyState === WebSocket.OPEN) {
      console.log("[WS] Connected");
    }
    if (readyState === WebSocket.CLOSED) {
      console.log("[WS] Disconnected, retrying...");
    }
  }, [readyState]);

  // Publish to Redis channel
  const publishToTopic = (channel, message) => {
    const payload = JSON.stringify({ [channel]: message });

    if (readyState === WebSocket.OPEN) {
      sendMessage(payload);
      console.log('published to web socket:',channel, message,payload);
    } else {
      console.warn('WebSocket is not open');
    }
  };

  return {
    readyState,
    status,
    alarmHistory,
    setAlarmHistory,
    robotOutput,
    robotInput,
    lhFieldInput,
    lhFieldOutput,
    rhFieldInput,
    rhFieldOutput,
    panelInput,
    panelOutput,
    lhClamp1Output,
    lhClamp2Output,
    rhClamp1Output,
    rhClamp2Output,
    lhClamp1RSSW,
    lhClamp2RSSW,
    rhClamp1RSSW,
    rhClamp2RSSW,
    lhCycletime,
    rhCycletime,
    lhJobCount,
    rhJobCount,
    systemStatus,
    lhStatus,
    rhStatus,
    lhRunningStatus,
    rhRunningStatus,
    publishStartStop: (val) => publishToTopic('inspection_command', val),
    publishLight1: (val) => publishToTopic('light1_status', val),
    publishLight2: (val) => publishToTopic('light2_status', val),
    publishRHClamp2PBREV: (val) => publishToTopic('rh_clamp2_rev', val),
    publishRHClamp2PBFWD: (val) => publishToTopic('rh_clamp2_fwd',  val),
    publishRHClamp1PBFWD: (val) => publishToTopic('rh_clamp1_fwd',  val),
    publishRHClamp1PBREV: (val) => publishToTopic('rh_clamp1_rev', val),
    publishLHClamp2PBREV: (val) => publishToTopic('lh_clamp1_rev',  val),
    publishLHClamp2PBFWD: (val) => publishToTopic('lh_clamp2_fwd',  val),
    publishLHClamp1PBFWD: (val) => publishToTopic('lh_clamp1_fwd',  val),
    publishLHClamp1PBREV: (val) => publishToTopic('lh_clamp1_rev',  val),
    publishLHHome: (val) => publishToTopic('lh_home', val),
    publishRHHome: (val) => publishToTopic('rh_home',  val),
    publishRobot1Home: (val) => publishToTopic('robot1_home',  val)
  };
}
