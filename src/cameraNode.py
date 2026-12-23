#!/usr/bin/env python3
"""
* @file single_camera_node.py
* @author Jay Kumar Verma (jverma@eternalrobotics.com)
* @brief  Single Camera Node that handles camera capture, inference, and PLC communication
* @version 1.0.0
* @date 2025-06-02
*
* @copyright Copyright (c) 2024
"""

import sys
import os
import cv2
import numpy as np
import json
import time
import random
import string
import rospy
import threading
from datetime import datetime
from std_msgs.msg import String, Bool
from sensor_msgs.msg import CompressedImage

# Import camera handlers (adjust paths as needed)
sys.path.insert(0, "/home/eternalrobotics/catkin_ws/src/vrm/src/include")
try:
    from include.ipCamHandler import IPCamHandler
    from include.simCamHandler import SimCamHandler
    from include.pylonGrabber import PylonCamera
except ImportError:
    print("Warning: Could not import camera handlers. Using simulation mode only.")


class CameraNode:
    def __init__(self):
        rospy.init_node("single_camera_node", anonymous=True)

        # Get parameters for single camera
        self.camera_id = rospy.get_param("~camera_id", "camera1")
        self.simulation_mode = rospy.get_param("~simulation_mode", True)
        self.camera_ip = rospy.get_param("~camera_ip", "")
        self.rtsp_url = rospy.get_param("~rtsp_url", "")
        self.simulation_image_path = rospy.get_param("~simulation_image_path", "")
        self.data_collection_img_path = rospy.get_param(
            "~data_collection_image_path", ""
        )
        self.ng_image_save_path = rospy.get_param("~ng_image_save_path", "")
        self.basler = rospy.get_param("~basler", False)

        # Inference parameters

        # Initialize camera
        self.camera = self.initialize_camera()

        # State variables
        self.model_name = "default_model_number"
        self.data_collection_flag = True
        self.image_saving_path = self.ng_image_save_path
        self.is_horizontal = False
        self.conf = 0.35
        self.iou = 0.5

        # Create directories
        os.makedirs(self.data_collection_img_path, exist_ok=True)
        os.makedirs(self.ng_image_save_path, exist_ok=True)

        # Publishers
        self.error_log_pub = rospy.Publisher("/errors/logs", String, queue_size=20)
        self.raw_image_pub = rospy.Publisher(
            f"/raw_image/{self.camera_id}",
            CompressedImage,
            queue_size=10,
        )
        self.machine_state_pub = rospy.Publisher(
            "/system/machine_state", String, queue_size=10
        )
        self.grab_done_pub = rospy.Publisher("/camera/grab/done", String, queue_size=10)
        self.camera_health_pub = rospy.Publisher(
            f"/{self.camera_id}/health", Bool, queue_size=10
        )

        # Subscribers
        self.master_recipe_sub = rospy.Subscriber(
            "/part/master/info", String, self.master_recipe_callback
        )
        self.data_collection_flag_sub = rospy.Subscriber(
            "/data_collection", Bool, self.data_collection_flag_callback
        )
        self.capture_sub = rospy.Subscriber(
            "/camera/grab/start", Bool, self.capture_callback
        )

        # Start health monitoring thread
        self.health_thread = threading.Thread(target=self.connectivity_checker)
        self.health_thread.daemon = True
        self.health_thread.start()

        rospy.loginfo(f"Single Camera Node initialized for {self.camera_id}")

    def initialize_camera(self):
        """Initialize camera based on configuration."""
        try:
            if self.simulation_mode:
                rospy.loginfo(f"Initializing simulation camera for {self.camera_id}")
                return SimCamHandler(self.simulation_image_path)
            else:
                if not self.basler:
                    rospy.loginfo(f"Initializing IP camera for {self.camera_id}")
                    return IPCamHandler(self.rtsp_url, self.camera_ip)
                else:
                    rospy.loginfo(f"Initializing Basler camera for {self.camera_id}")
                    return PylonCamera(str(self.camera_ip),nodeFile=self.rtsp_url, format_name="RGB")
        except Exception as e:
            rospy.logerr(f"Failed to initialize camera {self.camera_id}: {e}")
            return None

    def master_recipe_callback(self, msg):
        """Callback to receive the master recipe from GUI."""
        if msg.data:
            try:
                master_recipe = json.loads(msg.data)
                self.model_name = master_recipe.get("part_name", "default_model_number")
                rospy.loginfo(
                    f"Master recipe updated for {self.camera_id}: {self.model_name}"
                )
                self.machine_state_pub.publish("Recipe Loaded")

            except json.JSONDecodeError as e:
                self.log_error("master_recipe_callback", f"JSON decode error: {e}")

    def data_collection_flag_callback(self, msg):
        """Callback to handle data collection flag."""
        self.data_collection_flag = msg.data
        if self.data_collection_flag:
            self.image_saving_path = self.data_collection_img_path
            rospy.loginfo(f"Data collection enabled for {self.camera_id}")
        else:
            self.image_saving_path = self.ng_image_save_path
            rospy.loginfo(f"Data collection disabled for {self.camera_id}")

    def capture_callback(self, msg):
        """Callback to handle capture trigger."""
        if msg.data:
            rospy.loginfo(f"Capture triggered for {self.camera_id}")
            try:
                # Capture image
                image = self.capture_frame()
                if image is not None:
                    # Save image
                    if self.data_collection_flag:
                        self.save_image(image)

                    # Process inference

                    compressed_msg = CompressedImage()
                    compressed_msg.header.stamp = rospy.Time.now()
                    compressed_msg.header.frame_id = self.camera_id
                    compressed_msg.format = "png"
                    success, encoded_image = cv2.imencode(".png", image)
                    if success:
                        compressed_msg.data = np.array(encoded_image).tobytes()
                        self.raw_image_pub.publish(compressed_msg)
                        print(f"Published raw image from {self.camera_id}")
                    else:
                        rospy.logerr("Failed to encode annotated image")

                    # Notify grab completion
                    self.grab_done_pub.publish(self.camera_id)

                else:
                    rospy.logwarn(f"Failed to capture image from {self.camera_id}")

            except Exception as e:
                self.log_error("capture_callback", f"Error during capture: {e}")

    def capture_frame(self):
        """Capture frame from camera."""
        try:
            if self.camera is not None:
                return self.camera.capture_frame()
            else:
                rospy.logerr(f"Camera not initialized for {self.camera_id}")
                return None
        except Exception as e:
            self.log_error("capture_frame", f"Error capturing frame: {e}")
            return None

    def unique_id(self):
        """Generate a unique 16-character alphanumeric string."""
        millis = int(time.time() * 1000)
        random_part = "".join(
            random.choices(string.ascii_uppercase + string.digits, k=6)
        )
        time_part = format(millis, "x")[-10:]
        return (random_part + time_part).upper()
    
    def save_image(self, image):
        """Save image using PARTNAME_CAMERANO_YYYYMMDD-HHMMSS.png format."""
        try:
            if image is None:
                rospy.logwarn(f"No image to save for {self.camera_id}")
                return None

            # Extract only numeric part of camera_id
            camera_no = ''.join(filter(str.isdigit, self.camera_id))

            # Timestamp
            timestamp = time.strftime("%Y%m%d-%H%M%S")

            # Build filename
            partname = self.model_name
            image_name = f"{partname}_{camera_no}_{timestamp}.png"

            # Build folder path
            image_folder = os.path.join(
                self.image_saving_path, self.model_name, self.camera_id
            )
            os.makedirs(image_folder, exist_ok=True)

            # Full path
            image_path = os.path.join(image_folder, image_name)

            # Save image
            cv2.imwrite(image_path, image)
            rospy.loginfo(f"Image saved: {image_path}")
            return image_path

        except Exception as e:
            self.log_error("save_image", f"Error saving image: {e}")
            return None

    

    def generate_inspection_id(self):
        """Generate unique inspection ID with date and time."""
        now = datetime.now()
        inspection_date = now.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        millis = int(round(time.time() * 1000)) % 1000
        inspection_id = now.strftime("%Y%m%d%H%M%S") + f"{millis:03d}"
        return inspection_id, inspection_date

    def connectivity_checker(self):
        """Continuously check camera connectivity."""
        rate = rospy.Rate(0.5)  # Check every 2 seconds
        while not rospy.is_shutdown():
            try:
                if self.camera is not None:
                    if self.simulation_mode:
                        health_status = True
                    else:
                        health_status = self.camera.camera_connectivity()
                    self.camera_health_pub.publish(health_status)
                    if not health_status: 
                        rospy.logwarn(f"Camera {self.camera_id} connectivity issue")
                        self.log_error(
                            "connectivity_checker",
                            f"Camera connectivity issue - IP: {self.camera_ip}",
                        )
            except Exception as e:
                self.log_error("connectivity_checker", f"Health check error: {e}")
                self.camera_health_pub.publish(False)
            rate.sleep()

    def log_error(self, function_name, error_msg):
        """Log error message with timestamp."""
        time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        log_msg = {
            "node_name": "SingleCameraNode",
            "time_stamp": time_string,
            "camera_id": self.camera_id,
            "function_name": function_name,
            "error_msg": error_msg,
        }
        self.error_log_pub.publish(json.dumps(log_msg))
        rospy.logerr(f"{self.camera_id} - {function_name}: {error_msg}")

    def shutdown(self):
        """Cleanup on shutdown."""
        rospy.loginfo(f"Shutting down Single Camera Node for {self.camera_id}")
        if hasattr(self, "health_thread"):
            self.health_thread.join(timeout=1.0)


def main():
    try:
        camera_node = CameraNode()
        rospy.on_shutdown(camera_node.shutdown)
        rospy.loginfo("Single Camera Node started successfully")
        rospy.spin()
    except rospy.ROSInterruptException:
        rospy.loginfo("Single Camera Node interrupted")
    except Exception as e:
        rospy.logerr(f"Failed to start Single Camera Node: {e}")


if __name__ == "__main__":
    main()
