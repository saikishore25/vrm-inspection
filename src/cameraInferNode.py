#!/usr/bin/env python3
"""
* @file cameraInferNode.py
* @author Jay Kumar Verma (jverma@eternalrobotics.com)
* @brief  Multi Camera Node — camera orchestration, ROS pub/sub, image capture.
*         Inference logic is delegated to LogicClass (logicClass.py).
* @version 1.1.0
* @date 2025-06-02
*
* @copyright Copyright (c) 2024
"""

import gc
import sys
import os
import cv2
import numpy as np
import json
import time
import random
import string
from include.shifting_cropping import shift_boxes_to_big_box
import rospy
import threading
from datetime import datetime
from std_msgs.msg import String, Bool
from sensor_msgs.msg import CompressedImage
from cv_bridge import CvBridge
import torch
import torchvision
from ultralytics import YOLO
from ultralytics.utils.plotting import Annotator
import requests
import multiprocessing
from AsyncImageSaver import AsyncImageSaver
from inspectionClass import Inspector
import copy

# Import camera handlers
sys.path.insert(0, "/home/eternalrobotics/catkin_ws/src/vrm/src/include")
try:
    from include.ipCamHandler import IPCamHandler
    from include.simCamHandler import SimCamHandler
except ImportError:
    print("Warning: Could not import camera handlers. Using simulation mode only.")

from CameraProcess import CameraProcess
from include.shifting_cropping import shift_boxes_to_big_box, crop_image_by_big_box, revert_boxes_from_big_box
from include.inferenceEngine import InferenceEngine
from include.logicClass import LogicClass          # <-- NEW: modular logic


class MultiCameraNode:
    def __init__(self):
        rospy.init_node("multi_camera_node", anonymous=True)

        self.bridge = CvBridge()

        # ── ROS parameters ────────────────────────────────────────────
        self.num_cameras              = rospy.get_param("~num_cameras", 1)
        self.simulation_mode          = rospy.get_param("~simulation_mode", False)
        self.simulation_image_path    = rospy.get_param("~simulation_image_path", "")
        self.model_path_yolo          = rospy.get_param("~model_path_yolo", "")
        self.model_path_defect_det    = rospy.get_param("~model_path_defect_det", "")
        self.model_path_defect_cls    = rospy.get_param("~model_path_defect_cls", "")
        self.part_location_model_path = rospy.get_param(
            "~part_location_model_path",
            "/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/nn/run_file_part/weights/best.pt",
        )
        self.model_path_LR       = rospy.get_param("~model_path_LR", "")
        self.model_path_coating  = rospy.get_param("~model_path_coating", "")
        self.inspection_img_save_path = rospy.get_param("inspection_img_save_path")
        self.img_w = rospy.get_param("~img_width", 3840)
        self.img_h = rospy.get_param("~img_height", 2160)

        self.count_part_inspection = 0
        self.plc_callback_count    = 0
        self.inspector             = Inspector()

        # Variant-wise model JSON
        self.model_path_json_path = rospy.get_param("~model_path_json")
        self.model_path_json = {}
        with open(self.model_path_json_path) as f:
            self.model_path_json = json.load(f)

        self.inference_engine = InferenceEngine()
        self.inference_engine.setSeed()

        self.ignore_extra_prediction_list = ["W501480N","800N","W5011490N","820","10N","W601150N","W601260N","W601990N","P113240","PBL","750",
                                            "W6013100N","2100","W6011350","W501230N","U3501410","S20190N","S201640","0098247","W601930N","4010",
                                            "U3503900N","W601940N","W50140N","W5010060N","S201030Nbattery","W5014430","S201160","970","U3504470",
                                            "220N","W50130N","W50120N","S2011580","S2011590","GSL","Z10100060N","W501220N","P113810N","3340","590",
                                            "0119AU300180N","0119AU300170N","S201160","111","W50140N","3410","W601830N","3400","S201100N","W6013100N",
                                            "600N","EBH00090","Z1015800N","122","3305","W601950N","P113990","U3504460"]

        # Timing
        self.start_capture_trigger       = time.time()
        self.camera_grabdone_time_stamp  = time.time()

        # Camera state
        self.cameras        = {}
        self.camera_info    = {}
        self.required_cameras = set()

        self.load_camera_configurations()
        self.image_saver = AsyncImageSaver()

        # Multiprocessing setup
        self.tx_queues       = {}
        self.rx_queue        = multiprocessing.Queue()
        self.active_processes = []
        self.manager         = multiprocessing.Manager()
        self.camera_statuses = self.manager.dict()

        for cam_id in range(1, self.num_cameras + 1):
            cam_name = f"camera_{cam_id}"
            info = self.camera_info[cam_name]
            self.camera_statuses[cam_name] = {"ip_ok": True}
            trigger_q = multiprocessing.Queue()
            self.tx_queues[cam_name] = trigger_q
            p = CameraProcess(
                cam_name, info["rtsp_url"], info["camera_ip"],
                trigger_q, self.rx_queue, self.camera_statuses,
                self.simulation_mode, info["simulation_image_path"],
            )
            p.start()
            self.active_processes.append(p)

        self.collect_thread = threading.Thread(target=self.result_collector)
        self.collect_thread.daemon = True
        self.collect_thread.start()
        rospy.loginfo("Parallel Camera Workers Started")

        self.inspection_start_time = datetime.now().strftime("%Y-%m-%d_%H-%M-%S-%f")[:-3]

        # Common state variables
        self.use_partlocation_from_master = rospy.get_param("~use_partlocation_from_master", True)
        self.data_collection_flag         = False
        self.ng_image_save_path           = rospy.get_param("~ng_image_save_path", "")
        self.data_collection_img_path     = rospy.get_param("~data_collection_image_path", "")
        self.inspection_id   = ""
        self.inspection_date = ""

        self.class_names = {
            0: "hole", 1: "nut", 2: "stud", 3: "weld_spot",
            4: "nut_backside", 5: "stud_backside", 6: "c_shape", 7: "tack_welding",
        }
        self.class_colors = {
            0: (255, 0, 0), 1: (0, 255, 0), 2: (0, 0, 255),
            3: (0, 255, 255), 4: (255, 255, 0), 5: (255, 0, 255), 6: (255, 255, 255),
        }

        self.current_images           = {}
        self.image_received_flags     = {}
        self.model_loaded             = False
        self.yolo_model               = None
        self.defect_model_det         = None
        self.defect_model_cls         = None
        self.class_model_LR           = None
        self.class_model_coating      = None
        self.presence_absence_master  = {}
        self.variant_id               = "default_variant"
        self.exp_boxes                = {}
        self.exp_tolerances           = {}
        self.device                   = "cuda" if torch.cuda.is_available() else "cpu"

        os.makedirs(self.data_collection_img_path, exist_ok=True)
        os.makedirs(self.ng_image_save_path, exist_ok=True)

        # ── Publishers ────────────────────────────────────────────────
        self.raw_image_pubs    = {}
        self.camera_health_pubs = {}
        for cam_id in range(1, self.num_cameras + 1):
            camera_name = f"camera_{cam_id}"
            self.raw_image_pubs[camera_name] = rospy.Publisher(
                f"/inference/{camera_name}/rawImage", String, queue_size=20
            )
            self.camera_health_pubs[camera_name] = rospy.Publisher(
                f"/{camera_name}/health", Bool, queue_size=10
            )

        self.error_log_pub    = rospy.Publisher("/errors/logs", String, queue_size=20)
        self.machine_state_pub = rospy.Publisher("/system/machine_state", String, queue_size=10)
        self.grab_done_pub    = rospy.Publisher("/camera/grab/done", String, queue_size=10)
        self.inference_pub    = rospy.Publisher("/inspection_result", String, queue_size=10)
        self.overall_result_pub = rospy.Publisher("/inspection/result", Bool, queue_size=10)

        # ── Subscribers ───────────────────────────────────────────────
        self.master_recipe_sub = rospy.Subscriber(
            "/part/master/info", String, self.master_recipe_callback
        )
        self.data_collection_flag_sub = rospy.Subscriber(
            "/data_collection", Bool, self.data_collection_flag_callback
        )
        self.capture_sub = rospy.Subscriber(
            "/camera/grab/start", Bool, self.capture_callback
        )

        self.health_thread = threading.Thread(target=self.connectivity_checker)
        self.health_thread.daemon = True
        self.health_thread.start()

        # ── LogicClass (modular inference/inspection logic) ───────────
        self.logic = LogicClass(
            inspector=self.inspector,
            variant_id=self.variant_id,
            ignore_extra_prediction_list=self.ignore_extra_prediction_list,
            img_w=self.img_w,
            img_h=self.img_h,
            class_names=self.class_names,
            machine_state_pub=self.machine_state_pub,
            image_saver_cb=self.save_image,
            use_partlocation_from_master=self.use_partlocation_from_master
        )

        rospy.loginfo(f"Multi Camera Node initialized for {self.num_cameras} cameras")
        self.start_capture_time = time.time()

    # ── Result collector ──────────────────────────────────────────────

    def result_collector(self):
        """Collect camera frames, delegate inference to LogicClass, publish results."""
        image_url = []
        while not rospy.is_shutdown():
            if not self.rx_queue.empty():
                cam_name, image = self.rx_queue.get()
                self.current_images[cam_name] = image
                self.grab_done_pub.publish(cam_name)
                image_url.append((cam_name, self.inspection_image_saver(image, cam_name)))

                if len(self.current_images) == self.num_cameras:
                    images, camera_ids = [], []
                    for cam_id, img in self.current_images.items():
                        if img is not None:
                            images.append(img)
                            camera_ids.append(cam_id)
                            if self.data_collection_flag and cam_id in self.required_cameras:
                                self.save_image(img.copy(), cam_id)
                        else:
                            rospy.logwarn(f"[{cam_id}] Image None, skipping inference")

                    rospy.logwarn(
                        f"[TIME LOG] time taken from capture trigger to start of Inference "
                        f"{time.time() - self.start_capture_trigger} seconds"
                    )

                    if images:
                        self._run_and_publish(images, camera_ids)
                    else:
                        rospy.logerr("No valid images for inference")

                    for cam_id, image_path in image_url:
                        self.raw_image_pubs[cam_id].publish(image_path)
                    self.current_images = {}
                    image_url = []
            else:
                time.sleep(0.01)

    def _run_and_publish(self, images, camera_ids):
        """
        Delegate inference to LogicClass then publish results.
        Keeps all ROS I/O in MultiCameraNode; LogicClass stays ROS-agnostic
        for inspection_id / inspection_date stamping.
        """
        # Keep LogicClass in sync with mutable state that may change per cycle
        self.logic.put_image_h_w(self.img_w, self.img_h)
        self.logic.put_varient_id(self.variant_id)
        self.logic.put_presence_absence_master(self.presence_absence_master)

        results, overall_result = self.logic.run_presence_absence_batch(images, camera_ids,self.inference_engine)

        # Stamp inspection metadata (only MultiCameraNode knows these)
        results["inspection_id"]   = self.inspection_id
        results["inspection_date"] = self.inspection_date

        self.machine_state_pub.publish("Result")
        self.inference_pub.publish(json.dumps(results))
        self.overall_result_pub.publish(overall_result)
        rospy.logwarn(
            f"[TIME LOG] time taken from capture trigger to publish result "
            f"{time.time() - self.start_capture_trigger} seconds"
        )

    # ── Image helpers ─────────────────────────────────────────────────

    def inspection_image_saver(self, img, cam_id):
        """Save the raw inspection image and return its path for the UI."""
        date_time_year = datetime.now().strftime("%Y%m%d")
        save_dir = os.path.join(self.inspection_img_save_path, date_time_year, cam_id)
        os.makedirs(save_dir, exist_ok=True)
        img_filename = f"{self.inspection_id}.jpg"
        image_path   = os.path.join(save_dir, img_filename)
        self.image_saver.save_image(img, image_path)
        return image_path

    def save_image(self, image, camera_name, cropped=False):
        """Prepare image path and push save job to the async writer."""
        try:
            if image is None:
                rospy.logwarn(f"No image to save for {camera_name}")
                return None
            camera_no   = "".join(filter(str.isdigit, camera_name))
            timestamp   = time.strftime("%Y%m%d-%H%M%S")
            image_name  = f"{self.variant_id}_{camera_no}_{timestamp}.png"
            date_str    = datetime.now().strftime("%Y-%m-%d")
            if cropped:
                image_folder = os.path.join(
                    self.data_collection_img_path, self.variant_id,
                    "cropped_original", date_str, self.inspection_start_time, camera_name,
                )
            else:
                image_folder = os.path.join(
                    self.data_collection_img_path, self.variant_id,
                    date_str, self.inspection_start_time, camera_name,
                )
            os.makedirs(image_folder, exist_ok=True)
            image_path = os.path.join(image_folder, image_name)
            self.image_saver.save_image(image, image_path)
            return image_path
        except Exception as e:
            self.log_error(f"save_image_{camera_name}", f"Error preparing image save: {e}")
            return None

    # ── Camera management ─────────────────────────────────────────────

    def load_camera_configurations(self):
        for cam_id in range(1, self.num_cameras + 1):
            camera_name = f"camera_{cam_id}"
            self.camera_info[camera_name] = {
                "simulation": self.simulation_mode,
                "rtsp_url":   rospy.get_param(f"~{camera_name}_rtsp_url", ""),
                "camera_ip":  rospy.get_param(f"~{camera_name}_camera_ip", ""),
                "simulation_image_path": self.simulation_image_path + f"/{camera_name}",
            }

    def camera_images_required(self):
        self.required_cameras.update(
            self.inference_engine.camera_id_to_inf["presence_absence_model"]
        )
        for key, camera_ids in self.inference_engine.camera_id_to_inf.items():
            if key.split("_")[-1] == "patchcore":
                self.required_cameras.update(camera_ids)

    # ── ROS callbacks ─────────────────────────────────────────────────

    def master_recipe_callback(self, msg):
        if msg.data:
            try:
                self.count_part_inspection = 0
                self.plc_callback_count    = 0
                master_recipe  = json.loads(msg.data)
                self.variant_id = master_recipe.get("part_name", "default_variant")
                rospy.loginfo(f"Master recipe updated: {self.variant_id}")

                self.presence_absence_master = self.getMasterCopy(self.variant_id)
                rospy.loginfo(f"Master copy loaded: {self.presence_absence_master}")

                with open(self.model_path_json_path) as f:
                    self.model_path_json = json.load(f)

                self.inference_engine.varient_name = self.variant_id
                if self.variant_id in self.model_path_json:
                    model_config_detail = self.model_path_json.get(self.variant_id)
                    self.inference_engine.old_logic = False
                else:
                    model_config_detail = self.model_path_json.get("default_varient")
                    self.inference_engine.old_logic = True

                self.required_cameras.clear()
                self.inference_engine.putModelConfigJson(model_config_detail)
                self.inference_engine.putMaster(self.presence_absence_master)
                self.inference_engine.loadModel()
            except json.JSONDecodeError as e:
                self.log_error("master_recipe_callback", f"JSON decode error: {e}")

    def data_collection_flag_callback(self, msg):
        self.data_collection_flag = msg.data
        state = "enabled" if self.data_collection_flag else "disabled"
        rospy.loginfo(f"Data collection {state} for all cameras")

    def capture_callback(self, msg):
        if msg.data:
            self.start_capture_trigger = time.time()
            self.plc_callback_count   += 1
            rospy.loginfo("Triggering Parallel Capture...")
            self.inspection_id, self.inspection_date = self.generate_inspection_id()
            self.current_images = {}
            if not self.required_cameras:
                self.camera_images_required()
            for camera_id, q in self.tx_queues.items():
                q.put("CAPTURE" if camera_id in self.required_cameras else "DEFAULT_IMAGE")

    # ── API helpers ───────────────────────────────────────────────────

    def getMasterCopy(self, variant_id):
        url = f"http://localhost:5000/api/mastercopy/get_master_copy_details/{variant_id}"
        try:
            response = requests.get(url, timeout=3)
            if response.status_code == 200:
                return response.json().get(variant_id)
            rospy.logerr(f"Master copy API failed: {response.status_code}")
        except Exception as e:
            rospy.logerr(f"getMasterCopy error: {e}")
        return None

    def sanitize_payload(self, payload):
        if isinstance(payload, dict):
            return {k: self.sanitize_payload(v) for k, v in payload.items()}
        elif isinstance(payload, list):
            return [self.sanitize_payload(v) for v in payload]
        elif isinstance(payload, (np.integer, int)):
            return int(payload)
        elif isinstance(payload, (np.floating, float)):
            return float(payload)
        elif isinstance(payload, np.ndarray):
            return payload.tolist()
        return payload


    def generate_inspection_id(self):
        now         = datetime.now()
        inspection_date = now.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        millis      = int(round(time.time() * 1000)) % 1000
        inspection_id = now.strftime("%Y%m%d%H%M%S") + f"{millis:03d}"
        return inspection_id, inspection_date

    # ── Health monitoring ─────────────────────────────────────────────

    def connectivity_checker(self):
        rate = rospy.Rate(0.5)
        while not rospy.is_shutdown():
            for cam_id in range(1, self.num_cameras + 1):
                camera_name = f"camera_{cam_id}"
                try:
                    info = self.camera_info[camera_name]
                    if self.simulation_mode:
                        health_status = True
                    else:
                        health_status = self.camera_statuses[camera_name]["ip_ok"]
                    self.camera_health_pubs[camera_name].publish(health_status)
                    if not health_status:
                        rospy.logwarn(f"Camera {camera_name} connectivity issue")
                        self.log_error(
                            "connectivity_checker",
                            f"Camera {camera_name} connectivity issue - IP: {info['camera_ip']}",
                        )
                except Exception as e:
                    self.log_error(
                        f"connectivity_checker_{camera_name}", f"Health check error: {e}"
                    )
                    self.camera_health_pubs[camera_name].publish(False)
            rate.sleep()

    def clear_cuda(self):
        if torch.cuda.is_available():
            torch.cuda.synchronize()
            torch.cuda.empty_cache()

    def log_error(self, function_name, error_msg):
        time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        log_msg = {
            "node_name":     "MultiCameraNode",
            "time_stamp":    time_string,
            "function_name": function_name,
            "error_msg":     error_msg,
        }
        self.error_log_pub.publish(json.dumps(log_msg))
        rospy.logerr(f"{function_name}: {error_msg}")

    def shutdown(self):
        rospy.logwarn("Shutting down MultiCameraNode...")
        try:
            self.collect_thread.join(timeout=1)
            self.image_saver.stop()
        except Exception:
            pass
        for p in self.active_processes:
            try:
                if p.is_alive():
                    rospy.logwarn(f"Terminating process {p.pid}")
                    p.terminate()
                    p.join(timeout=2)
                    if p.is_alive():
                        rospy.logwarn(f"Force killing process {p.pid}")
                        p.kill()
            except Exception as e:
                rospy.logerr(f"Error stopping process: {e}")
        for q in self.tx_queues.values():
            try:
                q.close()
                q.cancel_join_thread()
            except Exception:
                pass
        try:
            self.rx_queue.close()
            self.rx_queue.cancel_join_thread()
        except Exception:
            pass
        try:
            self.manager.shutdown()
        except Exception:
            pass
        try:
            torch.cuda.empty_cache()
        except Exception:
            pass
        gc.collect()
        rospy.logwarn("Shutdown complete")


def main():
    import signal
    camera_node = MultiCameraNode()
    rospy.on_shutdown(camera_node.shutdown)
    rospy.loginfo("Multi Camera Node started successfully")
    signal.signal(signal.SIGINT,  lambda s, f: camera_node.shutdown())
    signal.signal(signal.SIGTERM, lambda s, f: camera_node.shutdown())
    rospy.spin()


if __name__ == "__main__":
    main()