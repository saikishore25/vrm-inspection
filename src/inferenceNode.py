#!/usr/bin/env python3
"""
* @file yolo_batch_inference_node.py
* @author Jay Kumar Verma (jverma@eternalrobotics.com)
* @brief  YOLO Batch Inference Node for multiple camera streams with batch collection and continuous processing
* @version 1.0.0
* @date 2025-06-02
*
* @copyright Copyright (c) 2024
"""

import rospy
import json
import time
import threading
import numpy as np
import cv2
from datetime import datetime
from std_msgs.msg import String, Bool
from sensor_msgs.msg import CompressedImage
from cv_bridge import CvBridge

# YOLO imports
import requests
import torch
import torchvision
from ultralytics import YOLO
from ultralytics.utils.plotting import Annotator
import requests


class YOLOBatchInferenceNode:
    def __init__(self):
        rospy.init_node("yolo_batch_inference_node", anonymous=True)

        # Initialize CV bridge
        self.bridge = CvBridge()

        # Model parameters
        self.model_path = rospy.get_param("~model_path", "")
        self.confidence_threshold = 0.5
        self.iou_threshold = 0.5

        # Camera configuration
        self.camera_ids = [
            f"camera_{i+1}" for i in range(rospy.get_param("~num_cameras", 9))
        ]

        # Class names (update based on your model)
        self.class_names = {
            0: "hole",
            1: "nut",
            2: "stud",
            3: "weld_spot",
            4: "nut_backside",
            5: "stud_backside",
            6: "c_shape",
        }

        self.class_colors = {
             0: (255, 0,0),
             1: (0,255,0),
             2: (0, 0,255),
             3: (0,255,255),
             4: (255, 255,0),
             5: (255,0,255),
             6: (255,255,255),
        }

        # State variables
        self.current_images = {}
        self.image_received_flags = {}
        self.model_loaded = False
        self.yolo_model = None
        self.variant_id = "default_variant"
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        # Batch processing control
        self.batch_lock = threading.Lock()
        self.stop_batch_thread = False
        self.presence_absence_master = {}

        # Load YOLO model
        self.load_yolo_model()

        # Publishers
        self.inference_pub = rospy.Publisher(
            "/inspection_result", String, queue_size=10
        )
        self.overall_result_pub = rospy.Publisher(
            "/inspection/result", Bool, queue_size=10
        )
        self.annotated_image_pubs = {}
        self.error_log_pub = rospy.Publisher("/errors/logs", String, queue_size=20)

        # Initialize annotated image publishers for each camera
        for camera_id in self.camera_ids:
            self.annotated_image_pubs[camera_id] = rospy.Publisher(
                f"/inference/{camera_id}/annotatedImage", CompressedImage, queue_size=10
            )
            self.current_images[camera_id] = None
            self.image_received_flags[camera_id] = False

        # Subscribers for each camera raw images
        self.image_subscribers = {}
        for camera_id in self.camera_ids:
            topic_name = f"/raw_image/{camera_id}"  # Adjust topic name as needed
            self.image_subscribers[camera_id] = rospy.Subscriber(
                topic_name, CompressedImage, self.create_image_callback(camera_id)
            )

        # Master recipe subscriber
        self.master_recipe_sub = rospy.Subscriber(
            "/part/master/info", String, self.master_recipe_callback
        )

        # Inference trigger subscriber

        # Start continuous batch processing thread
        self.batch_thread = threading.Thread(target=self.continuous_batch_processor)
        self.batch_thread.daemon = True
        self.batch_thread.start()

        rospy.loginfo(f"YOLO Batch Inference Node initialized on device: {self.device}")
        rospy.loginfo(f"Monitoring {len(self.camera_ids)} cameras for batch processing")

    def getMasterCopy(self, variant_id):
        url = f"http://localhost:5000/api/inspection/get_master_copy/{variant_id}"
        # headers = {"x-  ": token,
        # 'Content-Type': 'application/json'}
        response = requests.get(url)
        if response.status_code == 200:
            return response.json().get(variant_id)
        else:
            return None

    def create_image_callback(self, camera_id):
        """Create callback function for specific camera."""

        def image_callback(msg):
            try:
                print(f"Received image from {camera_id}")
                # Convert compressed image to OpenCV format
                cv_image = self.bridge.compressed_imgmsg_to_cv2(msg, "bgr8")

                with self.batch_lock:
                    self.current_images[camera_id] = cv_image
                    self.image_received_flags[camera_id] = True

                rospy.logdebug(f"Received image from {camera_id}")

            except Exception as e:
                self.log_error(
                    f"image_callback_{camera_id}", f"Error processing image: {e}"
                )

        return image_callback

    def load_yolo_model(self):
        """Load YOLO model."""
        try:
            rospy.loginfo(f"Loading YOLO model from: {self.model_path}")

            # Load YOLO model
            self.yolo_model = YOLO(self.model_path)

            # Move to GPU if available
            if self.device == "cuda":
                self.yolo_model.to(self.device)

            self.model_loaded = True
            rospy.loginfo("YOLO model loaded successfully")

        except Exception as e:
            self.log_error("load_yolo_model", f"Failed to load YOLO model: {e}")
            self.model_loaded = False

    def master_recipe_callback(self, msg):
        """Callback to receive master recipe updates."""
        if msg.data:
            try:
                master_recipe = json.loads(msg.data)
                self.variant_id = master_recipe.get("part_name", "default_variant")
                rospy.loginfo(f"Master recipe updated: {self.variant_id}")
                self.presence_absence_master = self.getMasterCopy(self.variant_id)
                rospy.loginfo(f"Master recipe updated: {self.presence_absence_master}")

            except json.JSONDecodeError as e:
                self.log_error("master_recipe_callback", f"JSON decode error: {e}")

    def continuous_batch_processor(self):
        """Continuous thread that processes batches when ready."""
        rospy.loginfo("Starting continuous batch processor thread")

        while not rospy.is_shutdown() and not self.stop_batch_thread:
            try:
                # Wait for batch ready signal (either from trigger or internal logic)

                # Count received images
                received_count = sum(
                    1 for flag in self.image_received_flags.values() if flag
                )
                # print(f"Received images count: {received_count}")
                # Check if we have all images or timeout reached
                all_received = received_count == len(self.camera_ids)
                # print(f"Images received: {received_count}/{len(self.camera_ids)}")
                if all_received:
                    self.process_current_batch()

                # Small sleep to prevent busy waiting
                time.sleep(0.1)

            except Exception as e:
                self.log_error(
                    "continuous_batch_processor", f"Error in batch processor: {e}"
                )
                time.sleep(1.0)

    def process_current_batch(self):
        """Process the current collected batch of images."""
        if not self.model_loaded:
            rospy.logwarn("YOLO model not loaded, skipping inference")
            self.overall_result_pub.publish(False)
            return

        try:
            # Get all available images'
            available_images = {}

            with self.batch_lock:
                for camera_id, image in self.current_images.items():
                    if image is not None and self.image_received_flags[camera_id]:
                        # Check if image is still recent enough
                        available_images[camera_id] = image

            rospy.loginfo(
                f"Processing YOLO batch inference for {len(available_images)} cameras"
            )

            # Prepare batch data
            camera_ids = list(available_images.keys())
            images = list(available_images.values())

            # Perform YOLO inference
            res_images = self.run_presence_absence_batch(images, camera_ids)

            # Publish annotated images
            self.publish_annotated_images(res_images, camera_ids)

            rospy.loginfo("YOLO batch inference completed successfully")
        except Exception as e:
            self.log_error(
                "process_current_batch", f"Error during batch inference: {e}"
            )
        finally:
            for camera_id in self.camera_ids:
                self.image_received_flags[camera_id] = False

    def run_presence_absence_batch(self, images, camera_ids):
        """Run YOLO presence/absence detection based pureclass_idly on count comparison."""
        results = {}
        res_images = {}
        results["hole"] = 0
        results["stud"] = 0
        results["spot"] = 0
        results["nut"] = 0
        results["stud_backside"] = 0
        results["nut_backside"] = 0
        results["c_shape"] = 0
        results["total_parts"] = 0
        results["total_hole"] = 0
        results["total_nut"] = 0
        results["total_spot"] = 0
        results["total_stud"] = 0
        results["total_nut_backside"] = 0
        results["total_stud_backside"] = 0
        results["total_c_shape"] = 0
        yolo_to_api = {
            "hole": "hole",
            "nut": "nut",
            "stud": "stud",
            "weld_spot": "spot",
            "nut_backside": "nut_backside",
            "stud_backside": "stud_backside",
            "c_shape": "c_shape",
        }
        yolo_to_master = {
            "hole": "Hole",
            "nut": "Nut",
            "stud": "Stud",
            "weld_spot": "Spot",
            "nut_backside": "Nut Backside",
            "stud_backside": "Stud Backside",
            "c_shape": "C Shape",
        }
        master_to_yolo = {
            "Hole": "hole",
            "Nut": "nut",
            "Stud": "stud",
            "Spot": "weld_spot",
            "Nut Backside": "nut_backside",
            "Stud Backside": "stud_backside",
            "C Shape": "c_shape",
        }
        try:
            # Run YOLO batch inference
            yolo_results = self.yolo_model(
                images, conf=0.5, iou=0.7, imgsz=(2144, 3840), verbose=True
            )

            overall_result = True
            for idx, (camera_id, image) in enumerate(zip(camera_ids, images)):
                try:
                    result = yolo_results[idx]
                    boxes = result.boxes
                    detected_counts = {
                        "Hole": 0,
                        "Nut": 0,
                        "Stud": 0,
                        "Spot": 0,
                        "Nut Backside": 0,
                        "Stud Backside": 0,
                        "C Shape": 0,
                    }
                    defects = []
                    annotated_img = self.create_annotated_image(image, result)
                    print(f"Processing results for camera: {camera_id},{detected_counts}")
                    if boxes is not None and len(boxes) > 0:
                        for box in boxes:
                            cls_id = int(box.cls[0])
                            cls_name = yolo_to_master[
                                self.yolo_model.names.get(cls_id, None)
                            ]
                            if cls_name in detected_counts:
                                print(f"Detected class: {cls_name} in camera: {self.yolo_model.names.get(cls_id, None)}")
                                detected_counts[cls_name] += 1
                            else:
                                print(f"Unknown class: {cls_name} in camera: {self.yolo_model.names.get(cls_id, None)}")

                            defects.append(
                                {
                                    "class_id": cls_id,
                                    "class_name": cls_name,
                                    # "confidence": confidence,
                                    # "bbox": bbox.tolist(),
                                }
                            )
                    print(f"Detected counts: {detected_counts}")
                    expected = self.presence_absence_master.get(camera_id, {})
                    mismatch = False

                    for key in expected:
                        print(
                            f"Mismatch in {camera_id} for {key}: expected {expected[key]}, detected {detected_counts[key]}"
                        )
                        if detected_counts[key] != expected[key] and expected[key] > 0:
                            mismatch = True
                            results[master_to_yolo[key]] = abs(
                                detected_counts[key] - expected[key]
                            )

                        results[
                            "total_" + yolo_to_api[master_to_yolo[key]]
                        ] += expected[key]
                        results["total_parts"] += expected[key]

                    status = 1 if not mismatch else 0  # OK=1, NG=0

                    overall_result = overall_result and status
                    results[camera_id] = {
                        "status": status,
                        "expected": expected,
                        "detected": detected_counts,
                        "timestamp": datetime.now().isoformat(),
                        # "defects_found": len(boxes),
                        # "defects": defects,
                        # "confidence": (
                        #     float(boxes.conf.mean()) if len(boxes.conf) > 0 else 0.0
                        # ),
                    }
                    res_images[camera_id] = annotated_img

                except Exception as e:
                    self.log_error(
                        f"run_yolo_inference_{camera_id}", f"YOLO infeclass_idrence error: {e}"
                    )
                    results[camera_id] = {
                        "status": 0,
                        "expected": self.presence_absence_master.get(camera_id, {}),
                        "defects_found": 0,
                        "defects": [],
                        "confidence": 1.0,
                        "timestamp": datetime.now().isoformat(),
                    }
                    res_images[camera_id] = image

        except Exception as e:
            self.log_error(
                "run_yolo_inference_batch", f"Batch YOLO inference error: {e}"
            )

            for camera_id in camera_ids:
                results[camera_id] = {
                    "status": 0,
                    "expected": self.presence_absence_master.get(camera_id, {}),
                    "timestamp": datetime.now().isoformat(),
                    "defects_found": 0,
                    "defects": [],
                    "confidence": 1.0,
                }
                res_images[camera_id] = self.current_images[camera_id]

        inspection_id, inspection_date = self.generate_inspection_id()
        results["inspection_id"] = inspection_id
        results["variation_id"] = self.variant_id
        results["result"] = int(overall_result)
        print("Final Results:", results)

        self.inference_pub.publish(json.dumps(results))
        self.overall_result_pub.publish(overall_result == True)

        return res_images

    def create_annotated_image(self, original_image, yolo_result):
        """Create annotated image with YOLO detection results."""
        try:
            # Create annotator
            annotator = Annotator(original_image.copy())

            # Plot boxes
            boxes = yolo_result.boxes
            if boxes is not None:
                for box in boxes:
                    # Extract box coordinates
                    bbox = box.xyxy[0].cpu().numpy()
                    class_id = int(box.cls[0])
                    confidence = float(box.conf[0])

                    # Get class name
                    class_name = self.class_names.get(class_id, f"class_{class_id}")

                    # Add box to image
                    annotator.box_label(
                        bbox,
                        f"",
                        color=self.class_colors[class_id],  # Red color for defects
                    )

            annotated_img = annotator.result()

            return annotated_img

        except Exception as e:
            self.log_error("create_annotated_image", f"Annotation error: {e}")
            return original_image  # Return original if annotation fails

    def publish_annotated_images(self, inference_results, camera_ids):
        """Publish annotated images for each camera."""
        for camera_id in camera_ids:
            try:
                if camera_id in inference_results:
                    # Create annotated image
                    annotated_img = inference_results[camera_id]

                    # Convert to compressed image message
                    compressed_msg = self.bridge.cv2_to_compressed_imgmsg(annotated_img)
                    compressed_msg.header.stamp = rospy.Time.now()
                    compressed_msg.header.frame_id = camera_id

                    # Publish annotated image
                    self.annotated_image_pubs[camera_id].publish(compressed_msg)

            except Exception as e:
                self.log_error(
                    f"publish_annotated_images_{camera_id}",
                    f"Error publishing annotated image: {e}",
                )

    def generate_inspection_id(self):
        """Generate unique inspection ID with date and time."""
        now = datetime.now()
        inspection_date = now.strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        millis = int(round(time.time() * 1000)) % 1000
        inspection_id = now.strftime("%Y%m%d%H%M%S") + f"{millis:03d}"
        return inspection_id, inspection_date

    def log_error(self, function_name, error_msg):
        """Log error message with timestamp."""
        time_string = datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]
        log_msg = {
            "node_name": "YOLOBatchInferenceNode",
            "time_stamp": time_string,
            "function_name": function_name,
            "error_msg": error_msg,
        }
        self.error_log_pub.publish(json.dumps(log_msg))
        rospy.logerr(f"{function_name}: {error_msg}")

    def shutdown(self):
        """Cleanup on shutdown."""
        rospy.loginfo("Shutting down YOLO Batch Inference Node")
        self.stop_batch_thread = True
        if hasattr(self, "yolo_model") and self.yolo_model:
            # Cleanup GPU memory if using CUDA
            if self.device == "cuda":
                torch.cuda.empty_cache()


def main():
    try:
        inference_node = YOLOBatchInferenceNode()
        rospy.on_shutdown(inference_node.shutdown)
        rospy.loginfo("YOLO Batch Inference Node started successfully")
        rospy.spin()
    except rospy.ROSInterruptException:
        rospy.loginfo("YOLO Batch Inference Node interrupted")
    except Exception as e:
        rospy.logerr(f"Failed to start YOLO Batch Inference Node: {e}")


if __name__ == "__main__":
    main()
