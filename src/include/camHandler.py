"""
* @file plcNode.py
* @author Jay Kumar Verma (jverma@eternalrobotics.com)
* @brief  The PLCNode class is a ROS node that subscribes to sensor input, triggers image capture, and publishes OK/NG signal back to PLC.
* @version 1.0.0
* @date 2025-06-02
*
* @copyright Copyright (c) 2024
"""

import sys, os

sys.path.insert(0, "/home/eternalrobotics/catkin_ws/src/vrm/src/include")
import cv2
import numpy as np
from std_msgs.msg import String, Boo
import json
import time
import random
import string
from std_msgs.msg import Bool
import rospy
import threading
from include.ipCamHandler import IPCamHandler
from include.simCamHandler import SimCamHandler
from include.pylonGrabber import PylonCamera
from datetime import datetime


class CamHandler:
    def __init__(
        self,
        camera_id,
        simulation_mode,
        camera_ip,
        id,
        rtsp_url,
        simulation_image_path,
        data_collection_img_path,
        ng_image_save_path,
        basler=False,
    ):

        self.camera_id = camera_id
        self.simulation_mode = simulation_mode
        self.camera_ip = camera_ip
        self.id = id
        self.simulation_image_path = simulation_image_path
        self.data_collection_img_path = data_collection_img_path
        self.ng_image_save_path = ng_image_save_path
        self.data_collection_flag = True
        os.makedirs(self.data_collection_img_path, exist_ok=True)
        os.makedirs(self.ng_image_save_path, exist_ok=True)

        self.data_collection_flag = False
        self.image_saving_path = self.ng_image_save_path

        print("Simulation Mode: ", self.simulation_mode)
        print("Camera IP: ", self.camera_ip)
        print("Camera ID: ", self.id)
        print("Simulation Image Path: ", self.simulation_image_path)

        self.rtsp_url = rtsp_url

        self.model_name = "default_model_number"

        if self.simulation_mode:
            self.simulation_camera = SimCamHandler(self.simulation_image_path)
        else:
            if not basler:
                self.camera = IPCamHandler(
                    self.rtsp_url,
                    self.camera_ip,
                )
            else:
                self.camera_ip = str(self.camera_ip)
                self.camera = PylonCamera(
                    self.camera_ip, format_name="RGB"
                )

        self.error_log_pub = rospy.Publisher("/errors/logs", String, queue_size=20)
        self.image_path_publisher = rospy.Publisher(
            "camera/image_path", String, queue_size=10
        )

    def masterRecipeCallback(self, msg):
        """Call back recieve the master recipe from GUI.

        Args:
            msg (string): Json string containing the master recipe.
        """
        if msg.data:
            try:
                master_recipe = json.loads(msg.data)
                self.model_name = master_recipe.get("part_name", "default_model_number")
                rospy.loginfo("Master recipe updated successfully.")
            except json.JSONDecodeError as e:
                rospy.logerr(f"Failed to decode master recipe JSON: {e}")
        else:
            time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
            log_msg = {
                "node_name": "CameraNode",
                "time_stamp": time_string,
                "camera_id": self.camera_id,
                "function_name": "masterRecipeCallback",
                "error_msg": str(f" {e}"),
            }
            self.error_log_pub.publish(json.dumps(log_msg))
            rospy.logwarn("Received empty master recipe message.")

    def dataCollectionFlagCallback(self, msg):
        if msg.data:
            print("Data Collection Flag is ON")
            self.data_collection_flag = True
            self.image_saving_path = self.data_collection_img_path
        else:
            print("Data Collection Flag is OFF")
            self.data_collection_flag = False
            self.image_saving_path = self.ng_image_save_path

    def captureCallback(self, msg):
        print("captureCallback called with msg: ", msg.data)
        try:
            if msg.data:

                if self.simulation_mode:
                    image = self.simulation_camera.capture_frame()
                else:
                    image = self.camera.capture_frame()

                self.saveImage(image)
                return image
        except Exception as e:
            time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
            log_msg = {
                "node_name": "CameraNode",
                "time_stamp": time_string,
                "camera_id": self.camera_id,
                "function_name": "captureCallback",
                "error_msg": str(f" {e}"),
            }
            self.error_log_pub.publish(json.dumps(log_msg))

    def uniqueId(self):
        """
        Generate a unique 16-character alphanumeric string using time and randomness.
        """
        millis = int(time.time() * 1000)
        random_part = "".join(
            random.choices(string.ascii_uppercase + string.digits, k=6)
        )
        time_part = format(millis, "x")[-10:]
        return (random_part + time_part).upper()

    def saveImage(self, image):
        try:
            print("in the image saving Function")

            image_name = self.uniqueId() + ".png"
            image_folder = os.path.join(
                self.image_saving_path, self.model_name, self.camera_id
            )
            os.makedirs(image_folder, exist_ok=True)
            image_path = os.path.join(image_folder, image_name)
            print(image_path)
            cv2.imwrite(image_path, image)
            print("after writing the image  ")
            self.image_path_publisher.publish(image_path)

        except Exception as e:
            time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
            log_msg = {
                "node_name": "CameraNode",
                "time_stamp": time_string,
                "camera_id": self.camera_id,
                "function_name": "saveImage",
                "error_msg": str(f" {e}"),
            }
            self.error_log_pub.publish(json.dumps(log_msg))

    def connectivity_checker(self):
        """
        Check the connectivity of the camera.
        """
        rate = rospy.Rate(1 / 2)
        while not rospy.is_shutdown():
            try:

                if self.simulation_mode:
                    self.camera_health_publisher_dic[self.camera_id].publish(True)

                else:

                    if self.camera.camera_concetivity():
                        self.camera_health_publisher_dic[self.camera_id].publish(True)
                    else:
                        self.camera_health_publisher_dic[self.camera_id].publish(False)
                        time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[
                            :-3
                        ]
                        log_msg = {
                            "node_name": "CameraNode",
                            "time_stamp": time_string,
                            "camera_id": self.camera_id,
                            "function_name": "connectivity_checker",
                            "error_msg": str(
                                f" camera is disconnected not able to ping the ip  {self.camera_ip} "
                            ),
                        }
                        self.error_log_pub.publish(json.dumps(log_msg))
            except Exception as e:
                time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
                log_msg = {
                    "node_name": "CameraNode",
                    "time_stamp": time_string,
                    "camera_id": self.camera_id,
                    "function_name": "connectivity_checker",
                    "error_msg": str(f" {e}"),
                }
                self.error_log_pub.publish(json.dumps(log_msg))

            rate.sleep()
