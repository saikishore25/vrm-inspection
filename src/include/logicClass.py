#!/usr/bin/env python3
"""
* @file logicClass.py
* @brief  LogicClass — inference/inspection logic separated from the
*         camera/ROS orchestration layer (MultiCameraNode).
*         Call run_presence_absence_batch() to run a full inspection cycle.
"""

import json
import time
import copy
import numpy as np
import rospy

from include.shifting_cropping import shift_boxes_to_big_box, revert_boxes_from_big_box
from inspectionClass import Inspector


class LogicClass:
    """
    Encapsulates presence/absence detection, position checking, and defect
    classification previously inside MultiCameraNode.

    Dependencies injected via constructor:
        inference_engine  – InferenceEngine instance
        inspector         – Inspector instance
        presence_absence_master – dict, updated by master_recipe_callback
        variant_id        – str
        ignore_extra_prediction_list – list[str]
        img_w, img_h      – int, sensor image dimensions
        class_names       – dict {cls_id: name}
        machine_state_pub – rospy.Publisher (publishes state strings)
        image_saver_cb    – callable(img, camera_id, cropped=False)
    """

    # ------------------------------------------------------------------
    # Class-level constants (rebuilt per call previously)
    # ------------------------------------------------------------------
    PARTS = [
        "hole", "stud", "weld_spot", "nut",
        "stud_backside", "nut_backside", "c_shape", "tack_welding",
    ]
    YOLO_TO_MASTER = {
        "hole": "Hole", "nut": "Nut", "stud": "Stud",
        "weld_spot": "Weld Spot", "nut_backside": "Nut Backside",
        "stud_backside": "Stud Backside", "c_shape": "C Shape",
        "tack_welding": "Tack Welding",
    }
    MASTER_TO_YOLO = {v: k for k, v in YOLO_TO_MASTER.items()}
    DEFECT_TYPES = [
        "rust", "burr", "dent", "scratch",
        "coating_plating", "coating_black", "lr_marking", "crack",
        "no_colour_part", "Anomaly",
    ]
    PARTS_CLASS_NAME_ID = {
        "Hole": 0, "Nut": 1, "Stud": 2, "Weld Spot": 3,
        "Nut Backside": 4, "Stud Backside": 5, "C Shape": 6,
    }

    def __init__(
        self,
        inspector: Inspector,
        variant_id: str,
        ignore_extra_prediction_list: list,
        img_w: int,
        img_h: int,
        class_names: dict,
        machine_state_pub,
        image_saver_cb,
        use_partlocation_from_master
    ):
        self.inspector = inspector
        self.use_partlocation_from_master = use_partlocation_from_master
        self.variant_id = variant_id
        self.ignore_extra_prediction_list = ignore_extra_prediction_list
        self.img_w = img_w
        self.img_h = img_h
        self.class_names = class_names
        self.machine_state_pub = machine_state_pub
        self._save_image = image_saver_cb
        self.count_part_inspection = 0
        self.part_location = None   # set during each batch run
        self.old_logic = True

    # ------------------------------------------------------------------
    # Public entry point
    # ------------------------------------------------------------------
    def put_presence_absence_master(self, master):
        self.presence_absence_master = master
    def put_image_h_w(self, img_w, img_h):
        self.img_w = img_w
        self.img_h = img_h
    def put_varient_id(self, variant_id):
        self.variant_id = variant_id
    def run_presence_absence_batch(self, images, camera_ids,inference_engine):
        """
        Run YOLO presence/absence detection, defect detection, and optional
        classification strictly based on master copy.

        Returns (results dict, overall_result bool).
        """
        self.count_part_inspection += 1
        overall_result = True
        sam_part = True

        results = self._build_result_skeleton()

        # ---------- INFERENCE ----------
        self.machine_state_pub.publish("Inference")
        t0 = time.time()
        self.old_logic = inference_engine.old_logic
        infer = inference_engine.Infernce(images, camera_ids)
        rospy.logwarn(
            f"[TIME LOG] pure inference took {time.time() - t0:.3f}s"
        )

        part_locations      = infer.get("part_location")
        presence_results    = infer.get("presence_absence_model")
        defect_det_results  = infer.get("defect_det")          # noqa: F841
        class_lr_results    = infer.get("class_lr")            # noqa: F841
        class_coat_results  = infer.get("class_coat_model")    # noqa: F841
        part_classification = infer.get("part_classification")
        part_bend_detection = infer.get("patchcore")
        cropped_part_images = infer.get("part_images")

        # Save cropped images
        for i, img in enumerate(cropped_part_images):
            if img is not None:
                self._save_image(img.copy(), f"camera_{i + 1}", cropped=True)

        # Filter None entries from bend detection
        if part_bend_detection is not None:
            part_bend_detection = [
                (item, cam)
                for cam, item in zip(camera_ids, part_bend_detection)
                if item is not None
            ]

        # ---------- PART CLASSIFICATION ----------
        if part_classification is not None:
            part_classification = [p for p in part_classification if p is not None]
            probs      = part_classification[0].probs.data
            class_id   = probs.argmax().item()
            confidence = probs[class_id].item()
            class_name = part_classification[0].names[class_id]
            rospy.logwarn(f"Part classification: {class_name} ({confidence:.3f})")
            if class_name != self.variant_id:
                overall_result = False
                sam_part = False

        # ---------- PART LOCATION ----------
        self.machine_state_pub.publish("Part Position")
        self.img_h, self.img_w = images[0].shape[:2]
        self.part_location = self._extract_part_locations(part_locations, camera_ids)

        # ---------- SHIFT MASTER BOXES ----------
        self.machine_state_pub.publish("Shifting Master Boxes")
        master_wrst_part_loc = self.convertMasterPartsWRTPartLocation(
            self.presence_absence_master, self.part_location
        )

        # ---------- POSITIONING CHECK ----------
        inspection_result_list = {}
        overall_position_result = True
        if presence_results is not None:
            inspection_result_list, overall_position_result = self.checkPositioning(
                presence_results, camera_ids, master_wrst_part_loc, images, self.part_location
            )
        overall_result &= overall_position_result

        # ---------- MASTER DEFECTS ----------
        master_defects = self._parse_master_defects()

        # ---------- MASTER TOTALS ----------
        for cam_id, cam_data in self.presence_absence_master.items():
            if not cam_id.startswith("camera_"):
                continue
            for master_part, exp in cam_data.items():
                yolo_key = self.MASTER_TO_YOLO.get(master_part)
                if not yolo_key:
                    continue
                exp_count = exp.get("count", 0)
                results[f"total_{yolo_key}"] += exp_count
                results["total_parts"] += exp_count

        self.machine_state_pub.publish("Inspection")

        is_ignore_variant = self.variant_id in self.ignore_extra_prediction_list
        if is_ignore_variant:
            for v in inspection_result_list.values():
                for k, d in v["bounding_boxes"].items():
                    results[k] += len(d["ok"])

        # ---------- CAMERA LOOP ----------
        for idx, (camera_id, image) in enumerate(zip(camera_ids, images)):
            cam_key = camera_id.replace("camera_", "cam_")
            results["bounding_boxes"].setdefault(cam_key, {})
            results["camera_results"][camera_id] = {"status": int(sam_part)}
            results["classification_results"].setdefault(camera_id, {})

            presence = presence_results[idx] if presence_results is not None else None
            camera_master = self.presence_absence_master.get(camera_id, {})

            # -- YOLO DETECTION --
            detected_counts, detected_boxes = self._detect_parts(
                presence, camera_master.keys()
            )

            if is_ignore_variant:
                results["bounding_boxes"] = {
                    k: v["bounding_boxes"] for k, v in inspection_result_list.items()
                }

            # -- MASTER CHECK --
            mismatch = self._check_master_parts(
                camera_id, cam_key, camera_master,
                detected_counts, detected_boxes,
                results, is_ignore_variant,
            )

            # -- ANOMALY / BEND --
            self._check_anomaly(
                camera_id, image, master_defects,
                part_bend_detection, results,
            )

            if mismatch:
                results["camera_results"][camera_id]["status"] = 0
                overall_result = False

        # ---------- FINAL ----------
        results["inspection_id"]   = None
        results["inspection_date"] = None

        if any(results[d] > 0 for d in self.DEFECT_TYPES):
            overall_result = False

        results["result"] = int(overall_result)
        results["position_checking"] = inspection_result_list
        return results, overall_result

    # ------------------------------------------------------------------
    # Private helpers for run_presence_absence_batch
    # ------------------------------------------------------------------

    def _build_result_skeleton(self):
        r = {p: 0 for p in self.PARTS}
        r.update({f"total_{p}": 0 for p in self.PARTS})
        r.update({d: 0 for d in self.DEFECT_TYPES})
        r.update({
            "total_parts": 0,
            "bounding_boxes": {},
            "camera_results": {},
            "defects": [],
            "classification_results": {},
            "variant_id": self.variant_id,
            "variation_id": self.variant_id,
        })
        return r

    def _extract_part_locations(self, part_locations, camera_ids):
        locations = [None] * 9
        for result, camera_id in zip(part_locations, camera_ids):
            boxes = result.boxes.xywhn.cpu().numpy()
            idx = int(camera_id.split("_")[-1]) - 1
            locations[idx] = (
                [boxes[0][0], boxes[0][1], boxes[0][2], boxes[0][3]]
                if boxes is not None and len(boxes)
                else [0.5, 0.5, self.img_w, self.img_h]
            )
        return locations

    def _parse_master_defects(self):
        raw = self.presence_absence_master.get("defects", [])
        try:
            defects = json.loads(raw) if isinstance(raw, str) else raw
            defects = [d.lower() for d in defects]
            rospy.loginfo(f"Master defects: {defects}")
            return defects
        except Exception as e:
            rospy.logerr(f"Master defects parse failed: {e}")
            return []

    def _detect_parts(self, presence, expected_parts):
        """Return (detected_counts, detected_boxes) dicts keyed by master part name."""
        detected_counts = {k: 0 for k in expected_parts}
        detected_boxes  = {k: [] for k in expected_parts}
        if presence and getattr(presence, "boxes", None):
            for box in presence.boxes:
                cls_id      = int(box.cls[0])
                master_name = self.YOLO_TO_MASTER.get(self.class_names[cls_id])
                if master_name in expected_parts:
                    detected_counts[master_name] += 1
                    detected_boxes[master_name].append(box.xyxy[0].cpu().numpy().tolist())
        return detected_counts, detected_boxes

    def _check_master_parts(
        self, camera_id, cam_key, camera_master,
        detected_counts, detected_boxes, results, is_ignore_variant,
    ):
        """Compare detections against master expectations; return mismatch flag."""
        mismatch = False
        for master_part, exp in camera_master.items():
            yolo_key  = self.MASTER_TO_YOLO.get(master_part)
            exp_count = exp.get("count", 0)

            if is_ignore_variant and yolo_key != "weld_spot":
                continue
            if not yolo_key or exp_count == 0:
                continue

            det_count = detected_counts.get(master_part, 0)
            det_boxes = detected_boxes.get(master_part, [])

            if not is_ignore_variant:
                results["bounding_boxes"][cam_key].setdefault(
                    yolo_key, {"ok": [], "ng": []}
                )

            bucket, is_mismatch = self._classify_detection(yolo_key, det_count, exp_count)
            mismatch |= is_mismatch

            if bucket == "ok":
                results[yolo_key] += det_count
            for b in det_boxes:
                results["bounding_boxes"][cam_key][yolo_key][bucket].append(
                    self._normalize_box(b, camera_id)
                )
        return mismatch

    def _check_anomaly(self, camera_id, image, master_defects, part_bend_detection, results):
        """Handle bend/anomaly detection results."""
        if part_bend_detection is None:
            return
        if "bend" not in master_defects and "anomaly" not in master_defects:
            return

        img_h, img_w = image.shape[:2]
        any_anomaly = False

        for anomaly, cam_id in part_bend_detection:
            bend_res, is_anomaly, bboxes = anomaly
            if is_anomaly:
                for x1, y1, w, h in bboxes:
                    results["bounding_boxes"] \
                        .setdefault(cam_id, {}) \
                        .setdefault("Anomaly", {}) \
                        .setdefault("ng", []) \
                        .append({"x": x1/img_w, "y": y1/img_h,
                                 "width": w/img_w, "height": h/img_h,
                                 "confidence": 1.0})
            any_anomaly = any_anomaly or is_anomaly

        if any_anomaly:
            for label in ("Anomaly", "bend"):
                if label not in results["defects"]:
                    results["defects"].append(label)
            results["bend"]    = 1
            results["Anomaly"] = 1

    # ------------------------------------------------------------------
    # Shared normalization helpers
    # ------------------------------------------------------------------

    def _normalize_box(self, box, camera_id):
        """
        Normalize a bounding box (xyxy) to [0,1] relative coordinates.
        Uses old_logic path or revert_boxes path depending on engine config.
        """
        x1, y1, x2, y2 = box
        if self.old_logic:
            return {
                "x": x1 / self.img_w, "y": y1 / self.img_h,
                "width": (x2 - x1) / self.img_w,
                "height": (y2 - y1) / self.img_h,
            }
        idx = int(camera_id.split("_")[-1]) - 1
        rx, ry, rw, rh = revert_boxes_from_big_box(
            self.part_location[idx], [(x1, y1, x2, y2)], self.img_w, self.img_h
        )[0]
        return {"x": rx / self.img_w, "y": ry / self.img_h,
                "width": rw / self.img_w, "height": rh / self.img_h}

    @staticmethod
    def _classify_detection(yolo_key, det_count, exp_count):
        """Return (bucket, mismatch) — bucket is 'ok' or 'ng'."""
        if det_count == exp_count:
            return "ok", False
        if yolo_key == "weld_spot" and det_count >= exp_count:
            return "ok", False
        return "ng", True

    # ------------------------------------------------------------------
    # Position-checking
    # ------------------------------------------------------------------

    def checkPositioning(self, presence_results, camera_ids, master_for_position_checking, images, part_location):
        """Check detected part positions against master copy tolerances."""
        result_cam_id = [f"cam_{i}" for i in range(1, 10)]
        overall_result = True
        inspection_result_list = {}

        for result, cam_id in zip(presence_results, camera_ids):
            if result is None:
                continue

            idx        = int(cam_id.split("_")[-1]) - 1
            boxes      = result.boxes.xywhn.cpu().numpy()
            boxes_abs  = result.boxes.xywh.cpu().numpy().copy()
            cls_ids    = result.boxes.cls.cpu().numpy()
            master_labels = master_for_position_checking[idx]

            if self.old_logic:
                shifted = shift_boxes_to_big_box(
                    part_location[idx], boxes, self.img_w, self.img_h
                )
                unpredicted_cls, bounding_boxes, bb_index = self.inspector.inspect(
                    shifted, cls_ids, images[idx], master_labels
                )
            else:
                boxes_abs[:, 0] /= self.img_w
                boxes_abs[:, 1] /= self.img_h
                boxes_abs[:, 2] /= self.img_w
                boxes_abs[:, 3] /= self.img_h
                unpredicted_cls, bounding_boxes, bb_index = self.inspector.inspect(
                    boxes_abs, cls_ids, images[idx], master_labels
                )

            boxes_for_ui = result.boxes.xyxy.cpu().numpy()

            # Merge OK and NG box appending into one loop
            for status in ("OK", "NG"):
                for box_id in bb_index[status]:
                    if box_id == -1:
                        continue
                    x1, y1, x2, y2 = map(int, boxes_for_ui[box_id])
                    cls = cls_ids[box_id]
                    bounding_boxes[self.class_names[cls]][status.lower()].append(
                        self._normalize_box((x1, y1, x2, y2), cam_id)
                    )

            inspection_result_list[result_cam_id[idx]] = {
                "unpredicted_classes": unpredicted_cls,
                "bounding_boxes": bounding_boxes,
            }
            overall_result = bool(overall_result and len(unpredicted_cls) == 0)

        return inspection_result_list, overall_result

    # ------------------------------------------------------------------
    # Master-copy conversion helpers
    # ------------------------------------------------------------------

    def convertMasterPartsWRTPartLocation(self, master_copy, part_locations):
        """Shift master bounding boxes to be relative to the detected part location."""
        camera_ids = [f"camera_{i}" for i in range(1, 10)]
        result_master = copy.deepcopy(master_copy)
        use_master_loc = self.use_partlocation_from_master

        for cam, box in zip(camera_ids, part_locations):
            if use_master_loc:
                part_dict = result_master[cam].get("Part", "")
                box = [0.5, 0.5, 1, 1]
                if part_dict:
                    try:
                        raw = result_master[cam]["Part"]["bounding_boxes"][0]["location"]
                        box = tuple(map(float, raw.split()))
                    except Exception:
                        box = (0.5, 0.5, 1, 1)
            self.convert_locations_in_bounding_boxes(result_master[cam], box)

        return [
            self.changing_master_format(result_master[f"camera_{i}"])
            for i in range(1, 10)
        ]

    def convert_locations_in_bounding_boxes(self, obj, part_coordinate):
        """Recursively convert master 'location' strings to part-relative coords."""
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k == "bounding_boxes" and isinstance(v, list):
                    for box in v:
                        loc = box.get("location")
                        if loc and isinstance(loc, str):
                            box["location"] = shift_boxes_to_big_box(
                                part_coordinate,
                                [tuple(map(float, loc.split()))],
                                self.img_w, self.img_h, True,
                            )
                else:
                    self.convert_locations_in_bounding_boxes(v, part_coordinate)
        elif isinstance(obj, list):
            for item in obj:
                self.convert_locations_in_bounding_boxes(item, part_coordinate)

    def changing_master_format(self, camera_dic):
        """Convert master copy dict into a flat list for position-checking logic."""
        result = []
        for part, box_list in camera_dic.items():
            if part == "Part":
                continue
            for box in box_list.get("bounding_boxes", []):
                if isinstance(box.get("location"), list):
                    continue
                loc = box.get("location")
                if not loc:
                    rospy.logerr(
                        f"Empty location for part {part}. Box: {box}"
                    )
                    continue
                coord = tuple(map(float, loc.split()))
                result.append((
                    self.PARTS_CLASS_NAME_ID[part],
                    coord[0], coord[1], coord[2], coord[3],
                    float(box["tolerance"]),
                ))
        return result

    # ------------------------------------------------------------------
    # Geometry utilities
    # ------------------------------------------------------------------

    @staticmethod
    def bbox_centroid(bbox):
        x1, y1, x2, y2 = bbox
        return [(x1 + x2) / 2, (y1 + y2) / 2]

    def match_bboxes_with_tolerance(self, expected_boxes, detected_boxes, tolerances):
        if len(expected_boxes) != len(detected_boxes):
            return False
        used = [False] * len(detected_boxes)
        for i, exp in enumerate(expected_boxes):
            exp_c = np.array(self.bbox_centroid(exp))
            w, h  = exp[2] - exp[0], exp[3] - exp[1]
            tol_x, tol_y = w * tolerances[i], h * tolerances[i]
            matched = False
            for j, det in enumerate(detected_boxes):
                if used[j]:
                    continue
                det_c = np.array(self.bbox_centroid(det))
                if abs(det_c[0] - exp_c[0]) <= tol_x and abs(det_c[1] - exp_c[1]) <= tol_y:
                    matched = True
                    used[j] = True
                    break
            if not matched:
                return False
        return True