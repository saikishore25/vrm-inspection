#!/usr/bin/env python3

import rospy
import subprocess
import time
import socket

def is_port_open(host, port):
    """Check if a port on the given host is open."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(1)
    try:
        sock.connect((host, port))
        return True
    except socket.error:
        return False
    finally:
        sock.close()

def run_npm_start():
    rospy.loginfo("Starting npm start...")

    # Command to run npm run dev in a new terminal window
    # command = "gnome-terminal -- bash -c 'cd ~/catkin_ws/src/vrm_inspection_2.0/gui/dashbaord/frontend && npm start; exec bash'"
    # subprocess.Popen(command, shell=True)
    
    # Wait for the server to be ready
    rospy.loginfo("Waiting for the server to start...")
    while not is_port_open('localhost',5000):
        rospy.loginfo("Server not yet available, retrying...")
        time.sleep(1)  # Retry every second
    
    # Open the frontend in Firefox once the server is ready
    rospy.loginfo("Server is up! Opening frontend in Firefox...")
    command = "gnome-terminal -- bash -c 'firefox http://localhost:5000/ && exit; exec bash'"
    subprocess.Popen(command, shell=True)

if __name__ == '__main__':
    rospy.init_node('npm_start_node', anonymous=True)
    run_npm_start()
    rospy.spin()
