#!/usr/bin/env python3
import os
import sys
import cv2
import json
import rospy
from std_msgs.msg import String
from include.displayProjector import DisplayProjector
from include.ipCamHandler import IPCamHandler


class ProjectorPartNode:
    def __init__(self):
        rospy.init_node("projector_part_node", anonymous=True)
        rospy.loginfo("ProjectorPartNode initialized")

        # Configuration parameters
        self.simulation_mode = rospy.get_param("~simulation_mode", False)
        self.simulation_image_base_path = rospy.get_param("~simulation_image_base_path", "")
        self.base_master_image = rospy.get_param(
            "~base_master_image",
            "/home/hemanth/catkin_ws/src/vrm/data/master_recipes"
        )
        self.rtsp_url = rospy.get_param("~rtsp_url", "")
        self.ip = rospy.get_param("~ip", "")

        os.makedirs(self.base_master_image, exist_ok=True)

        # Camera initialization
        if self.simulation_mode:
            rospy.logwarn("Running in simulation mode (using static images).")
            self.camera = None
        else:
            self.camera = IPCamHandler(rtsp_url=self.rtsp_url, ip=self.ip)

        # Projector handler
        self.projector = DisplayProjector(
            screen_name="HDMI-0",
            resolution=(1920, 1080)
        )

        # ROS subscribers
        self.master_recipe = rospy.Subscriber(
            "/part/master/info",
            String,
            self.loadAndDisplayMasterImageCallback
        )

        self.master_image = rospy.Subscriber(
            "/master_image",
            String,
            self.saveMasterImageCallBack
        )


    def loadAndDisplayMasterImageCallback(self, msg):
        """Handle incoming master recipe JSON and display the corresponding image."""
        rospy.loginfo("Received master_recipe message in projectorPartNode.")

        master_recipe = json.loads(msg.data)
        part_name = master_recipe.get("part_name", "default_part")

        image_path = os.path.join(self.base_master_image, f"{part_name}.png")

        if os.path.exists(image_path):
            rospy.loginfo(f"Displaying master image: {image_path}")
            self.projector.display(image_path, async_mode=True)
        else:
            rospy.logerr(f"Master image not found: {image_path}")


    def captureImage(self, part_name):
        """Capture image from IP camera or from simulation directory."""
        save_path = os.path.join(self.base_master_image, f"{part_name}.png")

        if not self.simulation_mode:
            rospy.loginfo(f"Capturing new image for recipe '{part_name}'...")
            frame = self.camera.capture_frame()

            if frame is None:
                rospy.logerr("Failed to capture frame from IP camera.")
                return

            cv2.imwrite(save_path, frame)
            rospy.loginfo(f"Master image saved at: {save_path}")

        else:
            png_files = [
                f for f in os.listdir(self.simulation_image_base_path)
                if f.lower().endswith(".png")
            ]

            rospy.loginfo(f"Found {len(png_files)} PNG files in simulation path.")

            if not png_files:
                rospy.logerr("No PNG files found in simulation path.")
                return

            sim_path = os.path.join(self.simulation_image_base_path, png_files[0])

            if os.path.exists(sim_path):
                frame = cv2.imread(sim_path)
                cv2.imwrite(save_path, frame)
                rospy.loginfo(f"Loaded simulation image: {sim_path}")
            else:
                rospy.logerr(f"Simulation image not found: {sim_path}")


    def saveMasterImageCallBack(self, msg):
        """Handle request to capture and display a new master image."""
        part_name = msg.data

        self.captureImage(part_name)

        image_path = os.path.join(self.base_master_image, f"{part_name}.png")

        if os.path.exists(image_path):
            rospy.loginfo(f"Displaying master image: {image_path}")
            self.projector.display(image_path, async_mode=True)
        else:
            rospy.logerr(f"Master image not found: {image_path}")


    def run(self):
        """Keep node running."""
        rospy.spin()
        if self.camera:
            self.camera.release()



if __name__ == "__main__":
    try:
        node = ProjectorPartNode()
        node.run()
    except rospy.ROSInterruptException:
        pass
