#!/usr/bin/env python3
import os
import sys
import cv2
import json
import rospy
from std_msgs.msg import String
from include.displayProjector import DisplayProjector
import time 
# from include.ipCamHandler import IPCamHandler
image_path = "/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/data/master_recipes/Z10100060N.png"

projector = DisplayProjector(
        screen_name="HDMI-0",
        resolution=(1920, 1080)
    )
if os.path.exists(image_path):
    rospy.loginfo(f"Displaying master image: {image_path}")
    projector.display(image_path, async_mode=True)
else:
    rospy.logerr(f"Master image not found: {image_path}")


time.sleep(20)

