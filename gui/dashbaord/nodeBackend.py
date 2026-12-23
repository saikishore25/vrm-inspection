#!/usr/bin/env python3

import rospy
import subprocess

def find_and_kill_process_on_port(port):
    # Find the process using the specified port
    find_command = f"lsof -i :{port} -t"
    process = subprocess.Popen(find_command, shell=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    pid, error = process.communicate()

    if pid:
        # If there's a PID, kill the process
        pid = pid.strip().decode('utf-8')
        rospy.loginfo(f"Port {port} is in use by PID {pid}. Killing the process...")
        kill_command = f"kill -9 {pid}"
        kill_process = subprocess.Popen(kill_command, shell=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        kill_output, kill_error = kill_process.communicate()
        
        if kill_process.returncode == 0:
            rospy.loginfo(f"Successfully killed process {pid}.")
        else:
            rospy.logerr(f"Failed to kill process {pid}: {kill_error.decode('utf-8')}")
    else:
        rospy.loginfo(f"Port {port} is not in use.")

def run_node_server():
    rospy.loginfo("Starting node server...")
    # Port to be used
    port = 5000

    # Check and kill any process using the port
    find_and_kill_process_on_port(port)

    # Command to run node server with npm run dev
    command = "gnome-terminal -- bash -c 'cd ~/catkin_ws/src/vrm_inspection_2.0/gui/dashbaord/backend && npm start; exec bash'"
    subprocess.Popen(command, shell=True)

if __name__ == '__main__':
    rospy.init_node('node_server_node', anonymous=True)
    run_node_server()
    rospy.spin()
