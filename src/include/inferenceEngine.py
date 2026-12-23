import torch
from ultralytics import YOLO
import cv2
import json
import time
import numpy as np
import random
import sys

BASE_PATH = "/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0"

sys.path.append(f"{BASE_PATH}/src/include")
from patchCoreClass import PatchCoreDetector
from concurrent.futures import ThreadPoolExecutor, as_completed


class InferenceEngine:
    def __init__(self):
        self.master_json = None
        self.varient_model_path_json = {}
        self.old_logic = True
        self.varient_name = "default_varient"

        self.camera_id = [
            "camera_1",
            "camera_2",
            "camera_3",
            "camera_4",
            "camera_5",
            "camera_6",
            "camera_7",
            "camera_8",
            "camera_9",
        ]

        self.camera_id_to_inf = {
            "part_location": [],
            "presence_absence_model": [],
            "class_coat_model": [],
            "defect_det": [],
            "class_lr": [],
            "part_classification": [],
        }
        self.cropped_img_classifier = {"defect_cls": []}
        self.model_argument_json = {}
        self.model_object_json = {}
        self.coat_defect = ["Coating Plating", "Coating Black"]
        self.general_model_list = [
            "part_location"
        ]  # general model that you can replace from default model

    @staticmethod
    def setSeed(seed=42):
        random.seed(seed)
        np.random.seed(seed)
        torch.manual_seed(seed)
        torch.cuda.manual_seed(seed)
        torch.cuda.manual_seed_all(seed)
        torch.backends.cudnn.deterministic = True
        torch.backends.cudnn.benchmark = False

    # def modelArguments(self,):
    #     self.model_argument_json[]
    def putModelConfigJson(self, data):
        self.varient_model_path_json = data

    def putMaster(self, data):
        self.master_json = data
        self.inferenceImgList()

    def hasAnyPositiveCount(self, obj, key):
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k == key and isinstance(v, (int, float)) and v > 0:
                    return True

                if self.hasAnyPositiveCount(v, key):
                    return True

        elif isinstance(obj, list):
            for i in obj:
                if self.hasAnyPositiveCount(i, key):
                    return True

        return False

    def inferenceImgList(self):

        self.camera_id_to_inf = {
            "part_location": [],
            "presence_absence_model": [],
            "class_coat_model": [],
            "defect_det": [],
            "class_lr": [],
            "part_classification": [],
            "part_bend_detection_patchcore": [],
        }

        self.camera_id_to_inf["part_location"] = self.camera_id
        defeact_list = []
        if "defects" in self.master_json:
            if self.master_json["defects"] != []:
                defeact_list = self.master_json["defects"]
                defeact_list = "".join(defeact_list)
                # self.camera_id_to_inf["defect_det"] = self.camera_id
                if "l & r identification" in defeact_list:
                    self.camera_id_to_inf["class_lr"] = self.camera_id
                if any(item in defeact_list for item in self.coat_defect):
                    self.camera_id_to_inf["class_coat_model"].append(self.camera_id[7])

        # presence absence model camera image keys which are required
        for camera in self.camera_id:
            # print(camera)
            values = self.hasAnyPositiveCount(self.master_json[camera], "count")
            # print(values)
            if values:
                self.camera_id_to_inf["presence_absence_model"].append(camera)

    def putModelObj(self, model_object_json):
        """function to put the model objects

        Args:
            models (Dic): {"model_name":model_obj,..}
        """
        self.model_object_json = model_object_json

    def loadModel(self):
        # print(f" [LOADING] loading of model is started ", self.model_object_json)
        # unload all previously loaded models
        self.replaced_model_in_old_logic = []
        if self.model_object_json:  # correct truthiness check
            for model_name, model_obj in self.model_object_json.items():
                # Move model to CPU first, then delete
                try:
                    model_obj.model.cpu()  # move weights off GPU
                    del model_obj.model  # delete the underlying nn.Module
                except Exception as e:
                    print(f"Warning during unload of {model_name}: {e}")
                del model_obj

            self.model_object_json.clear()

            torch.cuda.empty_cache()
            torch.cuda.synchronize()  # wait for all CUDA ops to finish
            time.sleep(1)

            # load fresh models
            # print(
            #     f" [LOADING] loading of model for varient {self.varient_name} is started "
            # )
        if self.varient_name in self.varient_model_path_json:
            for key, value in self.varient_model_path_json[self.varient_name].items():
                if key.split("_")[-1] == "patchcore":
                    self.model_object_json[key] = {}
                    for cam_id, model_args in value.items():
                        model_path = model_args.get("model_path")
                        conf = model_args.get("conf", {})
                        imgsz = model_args.get("imgsz", 640)
                        detector = PatchCoreDetector()
                        detector.varient_name = self.varient_name
                        detector.load_model(model_path, conf=conf, imgsz=imgsz)
                        self.model_object_json[key][cam_id] = detector
                        self.camera_id_to_inf[key].append(cam_id)
                else:
                    self.model_object_json[key] = YOLO(value["model_path"])
                if key in self.general_model_list:
                    self.replaced_model_in_old_logic.append(key)
        # print(f" [LOADING] loading of model is done ")

        for model_name, model_confi in self.varient_model_path_json.items():
            # print(f"model name is {model_name}", model_confi)
            if model_name in self.replaced_model_in_old_logic:
                continue
            if model_name.split("_")[-1] == "patchcore":
                self.model_object_json[model_name] = {}
                for cam_id, model_args in model_confi.items():
                    model_path = model_args.get("model_path")
                    conf = model_args.get("conf", {})
                    imgsz = model_args.get("imgsz", 640)
                    detector = PatchCoreDetector()
                    detector.varient_name = self.varient_name
                    detector.load_model(model_path, conf=conf, imgsz=imgsz)
                    self.model_object_json[model_name][cam_id] = detector
                    self.camera_id_to_inf[model_name].append(cam_id)
            else:
                if "model_path" in model_confi:
                    self.model_object_json[model_name] = YOLO(model_confi["model_path"])
    def run_patchcore_parallel(
        self,
        model_name,
        model_inf_camera_id,
        part_images,
        part_bbox,
        camera_ids
    ):
        """
        Run PatchCore inference in parallel for multiple cameras.
        """

        out = [None] * 9

        def infer_single_camera(i, infer_cam_id):

            img = part_images[int(infer_cam_id.split("_")[-1]) - 1]

            model = self.model_object_json[model_name][infer_cam_id]

            result = model.predict(
                [img],
                part_box=part_bbox[i],
                verbose=True
            )[0]

            return infer_cam_id, result

        max_workers = min(len(model_inf_camera_id), 8)

        with ThreadPoolExecutor(max_workers=max_workers) as executor:

            futures = [
                executor.submit(infer_single_camera, i, infer_cam_id)
                for i, infer_cam_id in enumerate(model_inf_camera_id)
            ]

            for future in as_completed(futures):

                infer_cam_id, result = future.result()

                out[camera_ids.index(infer_cam_id)] = result

        return out

    def Infernce(self, images, camera_ids):
        """this will inference the images and return the result

        Args:
            images (list(images)): _description_
            camera_ids (list): list of camera_id

        """
        combined_result_json = {}
        # [images[image_index] for image_index in  camera_ids.index()]
        if self.old_logic:
            model_inf_camera_id = self.camera_id_to_inf["presence_absence_model"]
            if model_inf_camera_id != []:
                model_arguments = self.varient_model_path_json["presence_absence_model"]

                image_to_infer = [
                    images[camera_ids.index(infer_cam_id)]
                    for infer_cam_id in model_inf_camera_id
                ]
                part_results = self.model_object_json["presence_absence_model"].predict(
                    image_to_infer,
                    **{k: v for k, v in model_arguments.items() if k != "model_path"},
                )
            out = [None] * 9
            for infer_cam_id, result in zip(model_inf_camera_id, part_results):
                out[camera_ids.index(infer_cam_id)] = result
            combined_result_json["presence_absence_model"] = out

            part_results = None
            model_inf_camera_id = self.camera_id_to_inf["part_location"]
            if model_inf_camera_id != []:
                model_arguments = self.varient_model_path_json["part_location"]

                image_to_infer = [
                    images[camera_ids.index(infer_cam_id)]
                    for infer_cam_id in model_inf_camera_id
                ]
                part_results = self.model_object_json["part_location"].predict(
                    image_to_infer,
                    **{k: v for k, v in model_arguments.items() if k != "model_path"},
                )

            out = [None] * 9
            for infer_cam_id, result in zip(model_inf_camera_id, part_results):
                out[camera_ids.index(infer_cam_id)] = result
            combined_result_json["part_location"] = out

            default_img = np.zeros((640, 640, 3), dtype=np.uint8)
            part_images = [default_img] * 9
            part_bbox = [None] * 9
            for i, part_det in enumerate(part_results):
                img = part_det.orig_img  # original image (numpy array)

                for box in part_det.boxes.xyxy:
                    x1, y1, x2, y2 = map(int, box)
                    crop = img[y1:y2, x1:x2]
                    part_images[i] = crop
                    part_bbox[i] = [x1, y1, x2, y2]
            combined_result_json["part_images"] = part_images

            for model_name, model_inf_camera_id in self.camera_id_to_inf.items():
                if (
                    model_name == "part_location"
                    or model_name == "presence_absence_model"
                ):
                    continue
                start_time = time.time()
                if model_name.split("_")[-1] == "patchcore":
                    out = [None] * 9
                    for i, infer_cam_id in enumerate(model_inf_camera_id):
                        img = part_images[int(infer_cam_id.split("_")[-1]) - 1]
                        model = self.model_object_json[model_name][infer_cam_id]
                        result = model.predict([img], part_box=part_bbox[i], verbose=True)[0]
                        out[camera_ids.index(infer_cam_id)] = result
                    combined_result_json["patchcore"] = out
                    # combined_result_json["patchcore"] = self.run_patchcore_parallel(
                    #                                             model_name=model_name,
                    #                                             model_inf_camera_id=model_inf_camera_id,
                    #                                             part_images=part_images,
                    #                                             part_bbox=part_bbox,
                    #                                             camera_ids=camera_ids
                    #                                         )
                    print(f"Time taken for patchcore model: {time.time() - start_time} seconds")
                    
                elif model_inf_camera_id != []:
                    model_arguments = self.varient_model_path_json[model_name]

                    image_to_infer = [
                        part_images[camera_ids.index(infer_cam_id)]
                        for infer_cam_id in model_inf_camera_id
                    ]
                    results = self.model_object_json[model_name].predict(
                        image_to_infer,
                        **{
                            k: v
                            for k, v in model_arguments.items()
                            if k != "model_path"
                        },
                    )

                    out = [None] * 9
                    for infer_cam_id, result in zip(model_inf_camera_id, results):
                        out[camera_ids.index(infer_cam_id)] = result

                    # torch.cuda.empty_cache()

                    combined_result_json[model_name] = out
            if self.varient_name in self.varient_model_path_json:
                varient_specific_models = self.varient_model_path_json[
                    self.varient_name
                ]
                if any(
                    item not in self.replaced_model_in_old_logic
                    for item in varient_specific_models.keys()
                ):

                    for model_name, model_arguments in varient_specific_models.items():
                        if model_name in self.replaced_model_in_old_logic:
                            continue
                        model_inf_camera_id = model_arguments.get("camera_id", [])

                        if model_inf_camera_id != []:

                            image_to_infer = [
                                part_images[int(infer_cam_id.split("_")[-1]) - 1]
                                for infer_cam_id in model_inf_camera_id
                            ]
                            results = self.model_object_json[model_name].predict(
                                image_to_infer,  # verbose=True,conf=0.3, iou=0.3, imgsz=640)
                                **{
                                    k: v
                                    for k, v in model_arguments.items()
                                    if k not in ["model_path", "camera_id"]
                                },
                            )

                            out = [None] * 9
                            for infer_cam_id, result in zip(
                                model_inf_camera_id, results
                            ):
                                out[camera_ids.index(infer_cam_id)] = result

                            # torch.cuda.empty_cache()

                            combined_result_json[model_name] = out
        else:
            model_inf_camera_id = self.camera_id_to_inf["part_location"]
            part_results = None
            if model_inf_camera_id != []:
                model_arguments = self.varient_model_path_json["part_location"]

                image_to_infer = [
                    images[camera_ids.index(infer_cam_id)]
                    for infer_cam_id in model_inf_camera_id
                ]
                part_results = self.model_object_json["part_location"].predict(
                    image_to_infer,
                    **{k: v for k, v in model_arguments.items() if k != "model_path"},
                )

            out = [None] * 9
            for infer_cam_id, result in zip(model_inf_camera_id, part_results):
                out[camera_ids.index(infer_cam_id)] = result
            combined_result_json["part_location"] = out

            default_img = np.zeros((640, 640, 3), dtype=np.uint8)
            part_images = [default_img] * 9
            part_bbox = [None] * 9
            for i, part_det in enumerate(part_results):
                img = part_det.orig_img  # original image (numpy array)

                for box in part_det.boxes.xyxy:
                    x1, y1, x2, y2 = map(int, box)
                    crop = img[y1:y2, x1:x2]
                    part_images[i] = crop
                    part_bbox[i] = [x1, y1, x2, y2]
                    
            combined_result_json["part_images"] = part_images

            for model_name, model_inf_camera_id in self.camera_id_to_inf.items():
                if model_name == "part_location":
                    continue
                model_arguments = self.varient_model_path_json.get(model_name, {})
                # print(f"current model is {model_name}")
                if model_arguments is not {}:
                    if "part_classification" == model_name:
                        model_inf_camera_id = model_arguments.get("camera_id", [])
                        # print(
                        #     f"model_inf_camera_id for part cls is {model_inf_camera_id}"
                        # )
                start_time = time.time()
                if model_name.split("_")[-1] == "patchcore":
                    out = [None] * 9
                    for i, infer_cam_id in enumerate(model_inf_camera_id):
                        img = part_images[int(infer_cam_id.split("_")[-1]) - 1]
                        model = self.model_object_json[model_name][infer_cam_id]
                        result = model.predict([img], part_box=part_bbox[i], verbose=True)[0]
                        out[camera_ids.index(infer_cam_id)] = result
                    combined_result_json["patchcore"] = out
                    # combined_result_json["patchcore"] = self.run_patchcore_parallel(
                    #                         model_name=model_name,
                    #                         model_inf_camera_id=model_inf_camera_id,
                    #                         part_images=part_images,
                    #                         part_bbox=part_bbox,
                    #                         camera_ids=camera_ids
                    #                     )
                    print(f"Time taken for patchcore model: {time.time() - start_time} seconds")
                elif model_inf_camera_id != []:
                    image_to_infer = [
                        part_images[int(infer_cam_id.split("_")[-1]) - 1]
                        for infer_cam_id in model_inf_camera_id
                    ]
                    results = self.model_object_json[model_name].predict(
                        image_to_infer,
                        verbose=True,
                        **{
                            k: v
                            for k, v in model_arguments.items()
                            if k not in ["model_path", "camera_id"]
                        },
                    )

                    out = [None] * 9
                    for infer_cam_id, result in zip(model_inf_camera_id, results):
                        out[camera_ids.index(infer_cam_id)] = result

                    # torch.cuda.empty_cache()

                    combined_result_json[model_name] = out

        return combined_result_json


if __name__ == "__main__":

    image1 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_1/00060N.png")
    image2 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_2/00060N.png")
    image3 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_3/00060N.png")
    image4 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_4/00060N.png")
    image5 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_5/00060N.png")
    image6 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_6/00060N.png")
    image7 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_7/00060N.png")
    image8 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_8/5903.png")
    image9 = cv2.imread(f"{BASE_PATH}/data/simulation_images/camera_9/00060N.png")
    images = [image1, image8, image2, image3, image4, image5, image6, image7, image9]
    camera_ids = [
        "camera_1",
        "camera_8",
        "camera_2",
        "camera_3",
        "camera_4",
        "camera_5",
        "camera_6",
        "camera_7",
        "camera_9",
    ]

    sample_master = {
        "defects": [],
        "camera_1": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_2": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_3": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_4": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_5": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_6": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_7": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
        "camera_8": {
            "Hole": {
                "count": 3,
                "bounding_boxes": [
                    {
                        "location": "0.5149241693807354 0.4290938649141435 0.04114230477932462 0.05162894149220654",
                        "tolerance": 50,
                    },
                    {
                        "location": "0.5205711523896623 0.3251189132978942 0.015327525309944412 0.03585343159181009",
                        "tolerance": 50,
                    },
                    {
                        "location": "0.5161342371683626 0.48717642409287576 0.020974508318871377 0.032985157064465254",
                        "tolerance": 50,
                    },
                ],
            },
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
            "Part": {
                "count": 1,
                "bounding_boxes": [
                    {
                        "location": "0.5068570507965541 0.4039964627998764 0.16537593097571657 0.25384229567001537",
                        "tolerance": 60,
                    }
                ],
            },
        },
        "camera_9": {
            "Hole": {"count": 0, "bounding_boxes": []},
            "Nut": {"count": 0, "bounding_boxes": []},
            "Stud": {"count": 0, "bounding_boxes": []},
            "Weld Spot": {"count": 0, "bounding_boxes": []},
            "Nut Backside": {"count": 0, "bounding_boxes": []},
            "Stud Backside": {"count": 0, "bounding_boxes": []},
            "C Shape": {"count": 0, "bounding_boxes": []},
        },
    }
    data = None
    with open(f"{BASE_PATH}/config/model_path.json") as f:
        data = json.load(f)

    inference_engine = InferenceEngine()
    inference_engine.putModelConfigJson(data["590"])
    print(data["590"])
    inference_engine.loadModel()
    inference_engine.putMaster(sample_master)
    result = inference_engine.Infernce(images, camera_ids)
    print([type(result) for result in result["part_location"]])
    cv2.imwrite(
        "don_test.jpg",
        result["part_location"][1].orig_img,
    )
