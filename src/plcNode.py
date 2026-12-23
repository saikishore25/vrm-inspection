#!/usr/bin/env python3
"""
* @file plcNode.py
* @author Jay
* @modified_by Umang Patel
* @brief  ROS → PLC communication node using PLCHandler
* @version 2.0.0
"""

import sys
import json
import time
import threading
import rospy
from datetime import datetime
from std_msgs.msg import String, Bool
from include.PLCHandler import PLCHandler  # <-- USE YOUR CLASS


class PlcNode:

    def __init__(self):
        rospy.init_node("plc_node", anonymous=True)
        self.simulation_mode = rospy.get_param("~simulation_mode" , False)
        self.simulation_path = rospy.get_param("~simulation_path", "")
        self.plc_config = rospy.get_param("~config", "")
        rospy.loginfo("Starting PLCHandler…")
        self.plc = PLCHandler(
            self.plc_config, self.simulation_mode, self.simulation_path
        )

        self.guide_distance = -1
        self.arm_position = -1
        self.pitch_distance = -1
        self.start_inspection = False 
        self.camera_key = [f"camera_{i}" for i in range(1, 8)]
        self.camera_grab_done = 0
        self.enable_trigger = True
        self.last_plc_value = None
        self.fok_status = False
        self.write_plc_queue = []
        self.write_plc_queue_gui = []
        self.alaram_bypass = []
        self.alaram_registor_status = {}
        self.alaram_bypass_registors = {}
        self.alaram_bypass_register_read()

        rospy.Subscriber("/inspection/start", String, self.gui_start_callback)
        rospy.Subscriber("/inspection/result", Bool, self.inspection_result_callback)
        rospy.Subscriber("/fok_status", Bool, self.fok_status_callback)
        rospy.Subscriber("/camera/grab/done", String, self.camera_grab_done_callback)
        rospy.Subscriber("/part/master/info", String, self.master_recipe_callback)
        rospy.Subscriber("/gui/set/arm_value", String, self.arm_callback)
        rospy.Subscriber("/gui/set/guide_value", String, self.guide_callback)
        rospy.Subscriber("/output_signal", String, self.io_output_callback)
        rospy.Subscriber("/manual_action_outputs", String, self.manual_action_callback)
        rospy.Subscriber("/alarm_status",String,self.alaram_bypass_callback)
        self.error_log_pub = rospy.Publisher("/error/logs", String, queue_size=10)
        self.camera_capture_pub = rospy.Publisher(
            "/camera/grab/start", Bool, queue_size=10
        )
        self.machine_state_pub = rospy.Publisher(
            "/system/machine_state", String, queue_size=10
        )
        self.plc_health = rospy.Publisher("/plc/status", String, queue_size=4)
        self.power_supply_pub = rospy.Publisher("/power/status", String, queue_size=4)
        self.pressure_pub = rospy.Publisher("/pressure/status", String, queue_size=4)
        self.io_status_pub = rospy.Publisher("/io_status", String, queue_size=4)
        self.manual_actions_pub = rospy.Publisher(
            "/manual_action_inputs", String, queue_size=4
        )
        threading.Thread(target=self.processing_loop, daemon=True).start()
    def alaram_bypass_register_read(self):
        with open(self.plc_config) as f:
            data = json.load(f)
        self.alaram_bypass_registors = data["alarm_bypass"]
        self.alaram_registor_status = {k: False for k in self.alaram_bypass_registors}
        
        
    def alaram_bypass_callback(self,msg):
        """Callback that will recive the json of alaram bypass like door open alarm ... etc

        Args:
            msg (String): json 
        """
        gui_change = json.loads(msg.data)
        change_list = [(k, v) for k, v in gui_change.items() if v != self.alaram_registor_status.get(k)]
        self.alaram_registor_status = gui_change 
        if change_list is not []:
            for k,v in change_list:
                self.alaram_bypass.append((
                    self.alaram_bypass_registors[k],#bit, #
                    "alaram_his_bypass",
                    v))

    def manual_action_callback(self, msg):
        if msg.data:
            print("[PLC] Received Manual output: ", msg.data)
            data = json.loads(msg.data)
            key = list(data.keys())[0]
            value = data[key]
            if key == "guide_position_value":
                self.write_plc_queue.append(
                    {"key": "guide_distance", "value": int(value)}
                )
                self.write_plc_queue.append({"key": "guide_execute", "value": 1})
                time.sleep(1.0)
                self.write_plc_queue.append({"key": "guide_execute", "value": 0})
                print(f"[PLC] Guide Position Value Set to {value}, Executing...")
            elif key == "arm_position_value":
                self.write_plc_queue.append(
                    {"key": "arm_position", "value": int(value)}
                )
                self.write_plc_queue.append({"key": "arm_execute", "value": 1})
                time.sleep(1.0)
                self.write_plc_queue.append({"key": "arm_execute", "value": 0})
                print(f"[PLC] Arm Position Value Set to {value}, Executing...")

            elif key == "pitch_position_value":
                self.write_plc_queue.append(
                    {"key": "conv_pitch_distance", "value": int(value)}
                )
                self.write_plc_queue.append({"key": "pitch_execute", "value": 1})
                time.sleep(1.0)
                self.write_plc_queue.append({"key": "pitch_execute", "value": 0})
                print(f"[PLC] Arm Position Value Set to {value}, Executing...")

            elif key =="guide_switch":
                if value == "POS":
                    self.write_plc_queue.append({"key": "guide_position_mode", "value": 1})
                    self.write_plc_queue.append({"key": "guide_jog_mode", "value": 0})
                elif value == "JOG":
                    self.write_plc_queue.append({"key": "guide_position_mode", "value": 0})
                    self.write_plc_queue.append({"key": "guide_jog_mode", "value": 1})
            elif key =="arm_switch":
                if value == "POS":
                    self.write_plc_queue.append({"key": "arm_position_mode", "value": 1})
                    self.write_plc_queue.append({"key": "arm_jog_mode", "value": 0})
                elif value == "JOG":
                    self.write_plc_queue.append({"key": "arm_position_mode", "value": 0})
                    self.write_plc_queue.append({"key": "arm_jog_mode", "value": 1})
            elif key =="pitch_switch":
                if value == "POS":
                    self.write_plc_queue.append({"key": "pitch_position_mode", "value": 1})
                    self.write_plc_queue.append({"key": "pitch_jog_mode", "value": 0})
                elif value == "JOG":
                    self.write_plc_queue.append({"key": "pitch_position_mode", "value": 0})
                    self.write_plc_queue.append({"key": "pitch_jog_mode", "value": 1})
            else:
                self.write_plc_queue.append({"key": key, "value": int(value)})

    def io_output_callback(self, msg):
        if msg.data:
            print("[PLC] Received IO output: ", msg.data)
            self.write_plc_queue_gui.append(msg.data)

    def log_error(self, function, err):
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        log = {
            "node_name": "plc_node",
            "time_stamp": ts,
            "function_name": function,
            "error_msg": str(err),
        }
        self.error_log_pub.publish(json.dumps(log))

    def guide_home_callback(self, msg):
        if msg.data:
            self.write_plc_queue.append({"key": "guide_home_pb_x6", "value": 1})

    def arm_home_callback(self, msg):
        if msg.data:
            self.write_plc_queue.append({"key": "arm_home_pb_x11", "value": 1})

    def pitch_distance_callback(self, msg):
        if msg.data:
            self.write_plc_queue.append(
                {"key": "conv_pitch_distance", "value": int(msg.data)}
            )
            self.pitch_distance = int(msg.data)

    def arm_callback(self, msg):
        if msg.data:
            self.arm_position = int(msg.data)
            self.write_plc_queue.append({"key": "arm_position", "value": int(msg.data)})
            self.write_plc_queue.append({"key": "arm_execute", "value": 1})
            time.sleep(1.0)
            self.write_plc_queue.append({"key": "arm_execute", "value": 0})

    def guide_callback(self, msg):
        if msg.data:
            self.guide_distance = int(msg.data)

            self.write_plc_queue.append(
                {"key": "guide_distance", "value": int(msg.data)}
            )
            self.write_plc_queue.append({"key": "guide_execute", "value": 1})
            time.sleep(1.0)
            self.write_plc_queue.append({"key": "guide_execute", "value": 0})


    def master_recipe_callback(self, msg):
        try:
            data = json.loads(msg.data)
            self.guide_distance = int(data["guide_distance"])
            self.arm_position = int(data["arm_position"])
            self.pitch_distance = int(data["pitch_distance"])

            self.write_plc_queue.append(
                {"key": "guide_distance", "value": int(self.guide_distance)}
            )
            self.write_plc_queue.append(
                {"key": "arm_position", "value": int(self.arm_position)}
            )
            self.write_plc_queue.append(
                {"key": "conv_pitch_distance", "value": int(self.pitch_distance)}
            )
            self.write_plc_queue.append({"key": "guide_position_mode", "value": 1})
            self.write_plc_queue.append({"key": "guide_jog_mode", "value": 0})
            self.write_plc_queue.append({"key": "guide_execute", "value": 1})
            self.write_plc_queue.append({"key": "arm_execute", "value": 1})
            time.sleep(1.0)
            self.write_plc_queue.append({"key": "guide_execute", "value": 0})
            self.write_plc_queue.append({"key": "arm_execute", "value": 0})
            print("Master recipe set on PLC")
        except Exception as e:
            self.log_error("masterRecipeCallback", e)

    def fok_status_callback(self, msg):
        self.fok_status = msg.data
        rospy.loginfo(f"[PLC] FOK status updated: {self.fok_status}")        

    def inspection_result_callback(self, msg):

        print(f"Received inspection result: {msg.data}")

        self.write_plc_queue.append({"key": "cam_grab_done", "value": 1})
        #time.sleep(0.5)

        # -------- FINAL DECISION --------
        if msg.data:
            final_value = 1
            print("Part Accepted, Notified PLC 554-value: 1")

        else:
            if self.fok_status:
                final_value = 1
                print("Part Rejected BUT FOK TRUE -> Forced Accept -> 554-value: 1")
                self.fok_status = False  # one-shot reset
            else:
                final_value = 2
                print("Part Rejected, Notified PLC 554-value: 2")
        if self.simulation_mode:
            time.sleep(3)
        else: 
            time.sleep(1)
        self.last_plc_value = final_value

        self.write_plc_queue.append({
            "key": "inspection_result",
            "value": final_value
        })

        self.machine_state_pub.publish("Waiting for Next Part")


        #time.sleep(5)
        self.enable_trigger = True
        #self.write_plc_queue.append({"key": "vision_trigger", "value": 0})        




    def gui_start_callback(self, msg):
        if msg.data == "start":
            self.start_inspection = True
            self.write_plc_queue.append({"key": "inspection_start", "value": 1})
            self.write_plc_queue.append({"key": "check_bit", "value": 2})
        else:
            self.start_inspection = False
            self.write_plc_queue.append({"key": "inspection_start", "value": 0})
            self.write_plc_queue.append({"key": "check_bit", "value": 1})

    def camera_grab_done_callback(self, msg):
        if msg.data in self.camera_key:
            self.camera_grab_done += 1
            if self.camera_grab_done == len(self.camera_key):
                self.camera_grab_done = 0
                print("All camera grab done, notified PLC...")
        else:
            self.log_error(
                "camera_grab_done_callback", f"Unknown camera key {msg.data}"
            )

    def processing_loop(self):
        rate = rospy.Rate(20)
        while not rospy.is_shutdown():
            status, status_val = self.plc.getStatus()
            if "alarm_status" in status:
                if status["alarm_status"]:
                    self.error_log_pub.publish(
                        json.dumps(
                            {
                                "name": "IO Error",
                                "description": {
                                    "cause": [status["alarm_comment"]["cause"]],
                                    "remedy": [status["alarm_comment"]["remedy"]],
                                },
                            }
                        )
                    )
                    print(f"[PLC] Alarm Active: {status['alarm_comment']}")
                    self.plc.alarmSentCallback()

            while len(self.write_plc_queue) > 0:
                item = self.write_plc_queue.pop(0)
                self.plc.writeToPLC(item["key"], item["value"])

            while len(self.write_plc_queue_gui) > 0:
                item = self.write_plc_queue_gui.pop(0)
                self.plc.writeToPLC(item, not status["output"][item])
            #
            while len(self.alaram_bypass) > 0:
                bit_adress,item,value = self.alaram_bypass.pop(0)
                if value:
                    write_value = status["vision"][item] | (1 << bit_adress)
                else:
                    write_value = status["vision"][item] & ~(1 << bit_adress)
                    
                self.plc.writeToPLC(item,write_value)
            

            if self.start_inspection:
                vision = status.get("vision", {})
                if "vision_trigger" in vision :
                    if vision["vision_trigger"] and self.enable_trigger:
                        self.enable_trigger = False
                        print(f"PLC Vision Trigger: {vision['vision_trigger']}")
                        self.camera_capture_pub.publish(True)
                        self.plc.writeToPLC("vision_trigger", 0)
                        self.machine_state_pub.publish("Grabbing Image")

            vision_val = status_val.get("vision", {})
            if (
                "conv_pitch_distance" in vision_val
                and "guide_distance" in vision_val
                and "arm_position" in vision_val
            ):
                if self.guide_distance != vision_val["guide_distance"]:
                    self.guide_distance = vision_val["guide_distance"]
                if self.arm_position != vision_val["arm_position"]:
                    self.arm_position = vision_val["arm_position"]
                if self.pitch_distance != vision_val["conv_pitch_distance"]:
                    self.pitch_distance = vision_val["conv_pitch_distance"]
                self.manual_actions_pub.publish(
                    json.dumps(
                        {
                            "guide_distance": self.guide_distance,
                            "arm_position": self.arm_position,
                            "pitch_distance": self.pitch_distance,
                        }
                    )
                )

            obj = {}
            for block in ["input", "output"]:
                obj[block] = {}
                for name, value in status[block].items():
                    text = name.replace("_", " ").upper()
                    reg = name.split("_")[-1].upper()
                    obj[block][name] = {
                        "text": text,
                        "status": bool(value),
                        "register": reg,
                    }
            self.io_status_pub.publish(json.dumps(obj))

            if not self.simulation_mode:
                input = status.get("input", {})
                if "plc_status" in status and status["plc_status"]:
                    self.plc_health.publish("Connected")
                else:
                    self.plc_health.publish("Disconnected")
                if "raw_power_x3" in input and input["raw_power_x3"] == 1:
                    self.power_supply_pub.publish("MAIN")
                else:
                    self.power_supply_pub.publish("UPS")

                if "pressure_sw_x16" in input and input["pressure_sw_x16"] == 1:
                    self.pressure_pub.publish("NORMAL")
                else:
                    self.pressure_pub.publish("LOW PRESSURE")
            else:
                self.plc_health.publish("Connected (SIM)")
                self.power_supply_pub.publish("MAIN (SIM)")
                self.pressure_pub.publish("NORMAL (SIM)")

            rate.sleep()


def main():
    PlcNode()
    rospy.spin()


if __name__ == "__main__":
    main()
