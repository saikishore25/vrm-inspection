#!/usr/bin/env python3
"""
File: inspection.py
Version: 2.0.0
Author: Umang G. Patel (u.patel@eternalrobotics.com)
Date: 2022-08-26
Copyright (c) 2024, Eternal Robotics. All rights reserved.
Description: This file contains the Inspector class for performing inspection.
"""
import cv2
import numpy as np
from scipy.optimize import linear_sum_assignment
from collections import defaultdict


CLASS_COLORS_MAP = [
    (255, 0, 0),        # hole 0
    (255, 255, 255),
    (255, 255, 255),
    (255, 255, 255),
    (0, 255, 0),        # weld spot 4
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75),
]

CLASS_TO_CATEGORY = {
    0: 'hole',
    1: 'nut',
    2: 'stud',
    3: 'weld_spot',
    4: 'nut_backside',
    5: 'stud_backside',
    6: 'c_shape',
    7: 'tack_welding',
}

TOLERANCE_CLASS_WISE = {
    0: [0.79, 1.2],   # hole
    1: [0.9,  1.1],   # nut
    2: [0.8,  1.1],   # stud
    3: [0.9,  1.1],   # weld_spot
    4: [0.9,  1.1],   # nut_backside
    5: [0.9,  1.1],   # stud_backside
    6: [0.9,  1.1],   # c_shape
}


class Inspector:
    """
    Encapsulates all inspection logic: IoU computation, bounding-box drawing,
    area-tolerance checks, and the main inspect() pipeline.
    """

    IGNORE_CLASSES = [3, 6]
    DEFAULT_IOU_TOLERANCE = 0.1
    DEFAULT_PIXEL_TOLERANCE = 50

    # ------------------------------------------------------------------ #
    #  Construction                                                        #
    # ------------------------------------------------------------------ #

    def __init__(
        self,
        class_colors_map=None,
        class_to_category=None,
        tolerance_class_wise=None,
        ignore_classes=None,
    ):
        self.class_colors_map     = class_colors_map     or CLASS_COLORS_MAP
        self.class_to_category    = class_to_category    or CLASS_TO_CATEGORY
        self.tolerance_class_wise = tolerance_class_wise or TOLERANCE_CLASS_WISE
        self.ignore_classes       = ignore_classes       if ignore_classes is not None \
                                                         else self.IGNORE_CLASSES

    # ------------------------------------------------------------------ #
    #  Public helpers                                                      #
    # ------------------------------------------------------------------ #

    def get_iou_with_master(self, master_box, boxb, height, width):
        """
        Calculate IoU between a master box and a testing box.

        Parameters
        ----------
        master_box : tuple  (class, x, y, w, h, tolerance)
        boxb       : tuple  (class, x, y, w, h)
        height, width : int  – image dimensions

        Returns
        -------
        iou : float
        """
        cls1, x_b1, y_b1, w_b1, h_b1, _tolerance = master_box
        cls2, x_b2, y_b2, w_b2, h_b2             = boxb
        tolerance = self.DEFAULT_IOU_TOLERANCE

        if cls1 != cls2:
            return 0

        x_b1, y_b1 = x_b1 * width,  y_b1 * height
        w_b1, h_b1 = w_b1 * width,  h_b1 * height
        x_b2, y_b2 = x_b2 * width,  y_b2 * height
        w_b2, h_b2 = w_b2 * width,  h_b2 * height

        area_box1 = w_b1 * h_b1
        area_box2 = w_b2 * h_b2

        # Expand master box by tolerance for matching
        w_b1_exp = w_b1 * (1 + tolerance)
        h_b1_exp = h_b1 * (1 + tolerance)

        x1_b1 = x_b1 - w_b1_exp // 2;  x2_b1 = x_b1 + w_b1_exp // 2
        y1_b1 = y_b1 - h_b1_exp // 2;  y2_b1 = y_b1 + h_b1_exp // 2
        x1_b2 = x_b2 - w_b2     // 2;  x2_b2 = x_b2 + w_b2     // 2
        y1_b2 = y_b2 - h_b2     // 2;  y2_b2 = y_b2 + h_b2     // 2

        x1_i = max(x1_b1, x1_b2);  x2_i = min(x2_b1, x2_b2)
        y1_i = max(y1_b1, y1_b2);  y2_i = min(y2_b1, y2_b2)

        inter  = max(0, x2_i - x1_i) * max(0, y2_i - y1_i)
        union  = area_box1 + area_box2 - inter

        return inter / union if union > 0 else 0

    def generate_default_cam_view_image(
        self,
        text,
        width=4024,
        height=3036,
        font_scale=20,
        font_thickness=50,
    ):
        """
        Generate a white placeholder camera-view image with centred text.

        Returns
        -------
        image : numpy.ndarray
        """
        image     = np.ones((height, width, 3), dtype=np.uint8) * 255
        text_size = cv2.getTextSize(
            text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thickness
        )[0]
        text_x = (width  - text_size[0]) // 2
        text_y = (height + text_size[1]) // 2
        cv2.putText(
            image, text, (text_x, text_y),
            cv2.FONT_HERSHEY_SIMPLEX, font_scale, (0, 0, 0), font_thickness,
        )
        return image

    def draw_bbox(
        self,
        img,
        bbox,
        color,
        thickness,
        auto_color=False,
        label=None,
        master_box=False,
    ):
        """
        Draw a bounding box on *img* (in-place) and return it.

        Parameters
        ----------
        bbox : tuple  (class, x, y, w, h[, tolerance])
        """
        height, width, _ = img.shape

        if len(bbox) == 6:
            cls, x, y, w, h, tol = bbox
            w = w * (1 + tol)
            h = h * (1 + tol)
        else:
            cls, x, y, w, h = bbox

        px = int((x - w / 2) * width)
        py = int((y - h / 2) * height)
        pw = int(w * width)
        ph = int(h * height)

        if auto_color:
            color = self.class_colors_map[int(cls)]

        img = cv2.rectangle(img, (px, py), (px + pw, py + ph), color, thickness)

        if label is not None:
            cv2.putText(
                img, str(label), (px, py - 5),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2,
            )
        return img

    def get_enclosing_rectangle(self, bboxes, img_shape, tolerance=0):
        """
        Compute the minimal enclosing rectangle for a list of bounding boxes.

        Parameters
        ----------
        bboxes    : list of (class, x, y, w, h, tolerance)
        img_shape : (height, width, channels)

        Returns
        -------
        (x_min, y_min, enclosing_width, enclosing_height) : tuple of int
        """
        height, width, _ = img_shape

        if not bboxes:
            return (0, 0, width, height)

        x_min = y_min =  float('inf')
        x_max = y_max = float('-inf')

        for _, x, y, w, h, _ in bboxes:
            abs_x = (x - w / 2) * width
            abs_y = (y - h / 2) * height
            abs_w = w * width
            abs_h = h * height

            x_min = min(x_min, abs_x)
            y_min = min(y_min, abs_y)
            x_max = max(x_max, abs_x + abs_w)
            y_max = max(y_max, abs_y + abs_h)

        x_min = max(0,         int(x_min - tolerance))
        y_min = max(0,         int(y_min - tolerance))
        x_max = min(width  - 1, int(x_max + tolerance))
        y_max = min(height - 1, int(y_max + tolerance))

        return (x_min, y_min, x_max - x_min, y_max - y_min)

    def check_if_box_in_tolerance(self, master_box, testing_box, height, width):
        """
        Return True if the area ratio of testing_box to master_box falls
        within the per-class tolerance band.

        Parameters
        ----------
        master_box  : tuple  (class, x, y, w, h, tolerance)
        testing_box : tuple  (class, x, y, w, h)
        """
        master_cls, mx, my, mw, mh, tolerance = master_box
        _,          tx, ty, tw, th            = testing_box

        if float(tolerance) == 0.0:
            tolerance = self.DEFAULT_PIXEL_TOLERANCE

        # Absolute pixel dimensions
        mw_px = mw * width;   mh_px = mh * height
        tw_px = tw * width;   th_px = th * height

        area_ratio = (tw_px * th_px) / (mw_px * mh_px)
        lower = tolerance / 100
        upper = ((100 - tolerance) + 100) / 100

        return lower < area_ratio < upper

    @staticmethod
    def centroid_from_multiple_xywh(boxes, img_w, img_h):
        """
        Compute the mean centroid of a list of (x, y, w, h) boxes
        (normalised coordinates).

        Returns
        -------
        (cx, cy) : tuple of float  – pixel coordinates
        """
        sum_x = sum(x * img_w for x, y, w, h in boxes)
        sum_y = sum(y * img_h for x, y, w, h in boxes)
        n     = len(boxes)
        return sum_x / n, sum_y / n

    # ------------------------------------------------------------------ #
    #  Core pipeline                                                       #
    # ------------------------------------------------------------------ #

    def inspect(self, results_boxes, results_cls, img, master_labels):
        """
        Match predicted boxes against master labels and classify each as OK/NG.

        Parameters
        ----------
        results_boxes : list of [x, y, w, h]
        results_cls   : list of int
        img           : numpy.ndarray
        master_labels : list of (class, x, y, w, h, tolerance)

        Returns
        -------
        unpredicted_cls   : list of int
        bounding_boxes    : dict  {category: {"ok": [...], "ng": [...]}}
        bounding_boxes_ids: dict  {"OK": [...], "NG": [...]}
        """
        bounding_boxes = {
            cat: {"ok": [], "ng": []}
            for cat in self.class_to_category.values()
        }
        bounding_boxes_ids = {"OK": [], "NG": []}
        unpredicted_cls    = []
        predicted          = []
        master_match       = []
        box_index_ng       = []

        # Strip ignored classes from master labels
        master_labels = [
            (c, x, y, w, h, t)
            for c, x, y, w, h, t in master_labels
            if c not in self.ignore_classes
        ]

        height, width, _ = img.shape
        master_boxes      = [tuple(box) for box in master_labels]
        num_master        = len(master_boxes)

        is_master_matched    = [False] * num_master
        is_prediction_matched = [False] * len(results_boxes)
        area_check_result    = []

        if results_boxes is not None:
            testing_boxes = [
                (int(c), *tuple(box))
                for c, box in zip(results_cls, results_boxes)
            ]

            # ---- Build IoU cost matrix --------------------------------- #
            iou_scores  = defaultdict(dict)
            for mb in master_boxes:
                for tb in testing_boxes:
                    iou_scores[mb][tb] = self.get_iou_with_master(mb, tb, height, width)

            num_testing = len(testing_boxes)
            cost_matrix = np.zeros((num_master, num_testing))

            for i, mb in enumerate(master_boxes):
                for j, tb in enumerate(testing_boxes):
                    iou = iou_scores[mb][tb]
                    cost_matrix[i, j] = 1000 if iou == 0 else -iou

            # ---- Hungarian assignment ----------------------------------- #
            row_ind, col_ind = linear_sum_assignment(cost_matrix)
            is_master_matched     = [False] * num_master
            is_prediction_matched = [False] * num_testing

            for i, j in zip(row_ind, col_ind):
                if cost_matrix[i, j] != 1000:
                    is_master_matched[i]     = True
                    is_prediction_matched[j] = True
                    master_match.append(master_boxes[i])
                    predicted.append(testing_boxes[j])
                    box_index_ng.append(j)

            # ---- Area-tolerance check ----------------------------------- #
            area_check_result = [
                self.check_if_box_in_tolerance(mb, pb, height, width)
                for mb, pb in zip(master_match, predicted)
            ]

        # ---- Classify matched predictions ------------------------------ #
        for idx, bbox in enumerate(predicted):
            cls, x, y, w, h = bbox
            if area_check_result[idx]:
                bounding_boxes_ids["OK"].append(box_index_ng[idx])
            else:
                bounding_boxes_ids["NG"].append(box_index_ng[idx])
                unpredicted_cls.append(cls)

        # ---- Handle unmatched master boxes ----------------------------- #
        for idx, matched in enumerate(is_master_matched):
            if not matched:
                cls, x, y, w, h, tol = master_boxes[idx]
                unpredicted_cls.append(cls)
                bounding_boxes[self.class_to_category[cls]]["ng"].append(
                    {"x": x, "y": y, "width": w * (1 + 0.1), "height": h * (1 + 0.1)}
                )
        print(f"[Inspector] Unpredicted classes: {unpredicted_cls}")
        print(f"[Inspector] Bounding boxes: {bounding_boxes}")
        print(f"[Inspector] Bounding box IDs: {bounding_boxes_ids}")
        return unpredicted_cls, bounding_boxes, bounding_boxes_ids
    
# if __name__ == "__main__":
#     image1 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_1/00060N.png")
#     image2 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_2/00060N.png")
#     image3 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_3/00060N.png")
#     image4 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_4/00060N.png")
#     image5 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_5/00060N.png")
#     image6 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_6/00060N.png")
#     image7 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_7/00060N.png")
#     image8 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_8/00060N.png")
#     image9 = cv2.imread("/home/jay/catkin_ws/src/vrm_inspection_2.0/data/simulation_images/camera_9/00060N.png")
#     images = [image1, image2, image3, image4, image5, image6, image7, image8, image9]
#     master_copy  = {'defects': [], 'camera_1': {'Hole': {'count': 5, 'bounding_boxes': [{'location': '0.24023878158936218 0.5506535947712419 0.01613423716836257 0.037581699346405206', 'tolerance': 0}, {'location': '0.39916101769773377 0.5032679738562091 0.05646983008926909 0.11274509803921567', 'tolerance': 0}, {'location': '0.1277024773400331 0.5563725490196079 0.02016779646045326 0.05228758169934644', 'tolerance': 0}, {'location': '0.055098410082401406 0.5522875816993464 0.016940949026780734 0.044117647058823484', 'tolerance': 0}, {'location': '0.03493061362194816 0.6102941176470589 0.008873830442599432 0.0326797385620915', 'tolerance': 0}]}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_2': {'Hole': {'count': 0, 'bounding_boxes': []}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_3': {'Hole': {'count': 6, 'bounding_boxes': [{'location': '0.549612779292715 0.5106209150326797 0.055663118230851016 0.11764705882352938', 'tolerance': 0}, {'location': '0.7460471168175296 0.4354575163398693 0.024201355752543896 0.04901960784313725', 'tolerance': 0}, {'location': '0.8247015230132972 0.4117647058823529 0.02016779646045319 0.03758169934640526', 'tolerance': 0}, {'location': '0.661745727612835 0.4534313725490196 0.03146176247830712 0.05555555555555558', 'tolerance': 0}, {'location': '0.8856082683238661 0.39950980392156865 0.016134237168362597 0.03921568627450983', 'tolerance': 0}, {'location': '0.9295740646076541 0.39133986928104575 0.013714101593108152 0.0326797385620915', 'tolerance': 0}]}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_4': {'Hole': {'count': 1, 'bounding_boxes': [{'location': '0.49556308477870026 0.4738562091503268 0.06373023681503226 0.12254901960784315', 'tolerance': 0}]}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_5': {'Hole': {'count': 7, 'bounding_boxes': [{'location': '0.7004678968169052 0.4468954248366013 0.03791545734565216 0.07516339869281047', 'tolerance': 0}, {'location': '0.9110196918640372 0.45588235294117646 0.016940949026780783 0.03431372549019607', 'tolerance': 0}, {'location': '0.48628589840689174 0.42565359477124187 0.03872216920407018 0.07516339869281047', 'tolerance': 0}, {'location': '0.2656502051295333 0.4142156862745098 0.039528881062488364 0.0784313725490196', 'tolerance': 0}, {'location': '0.09382057928647164 0.40522875816993464 0.03468860991197957 0.07352941176470584', 'tolerance': 0}, {'location': '0.04420779999375665 0.3962418300653595 0.01936108460203511 0.03594771241830069', 'tolerance': 0}, {'location': '0.8642304040757856 0.45833333333333337 0.02984833876147086 0.06862745098039219', 'tolerance': 0}]}, 'Nut': {'count': 2, 'bounding_boxes': [{'location': '0.06800579981709148 0.517156862745098 0.03146176247830707 0.0326797385620915', 'tolerance': 0}, {'location': '0.8864149801822842 0.5669934640522876 0.029041626903052675 0.03104575163398693', 'tolerance': 0}]}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 2, 'bounding_boxes': [{'location': '0.13012261291528748 0.49836601307189543 0.0266214913277983 0.044117647058823595', 'tolerance': 0}, {'location': '0.8186511840751612 0.5449346405228759 0.025814779469380156 0.0326797385620915', 'tolerance': 0}]}}, 'camera_6': {'Hole': {'count': 1, 'bounding_boxes': [{'location': '0.6803001003564519 0.5694444444444444 0.04759599964666961 0.10784313725490202', 'tolerance': 0}]}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_7': {'Hole': {'count': 0, 'bounding_boxes': []}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_8': {'Hole': {'count': 4, 'bounding_boxes': [{'location': '0.369716034865472 0.2834967320261438 0.020167796460453247 0.039215686274509776', 'tolerance': 0}, {'location': '0.41448854300767823 0.28104575163398693 0.025814779469380156 0.02777777777777779', 'tolerance': 0}, {'location': '0.5717973553992135 0.2777777777777778 0.029041626903052675 0.03104575163398693', 'tolerance': 0}, {'location': '0.6165698635414197 0.2761437908496732 0.02016779646045319 0.03758169934640526', 'tolerance': 0}]}, 'Nut': {'count': 4, 'bounding_boxes': [{'location': '0.0966440707909351 0.3480392156862745 0.024201355752543896 0.037581699346405206', 'tolerance': 0}, {'location': '0.8831881327486116 0.3472222222222222 0.022587932035707636 0.04575163398692811', 'tolerance': 0}, {'location': '0.21240722247393673 0.40931372549019607 0.025008067610962026 0.04901960784313725', 'tolerance': 0}, {'location': '0.7750887437205822 0.40604575163398693 0.024201355752543896 0.0490196078431373', 'tolerance': 0}]}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}, 'camera_9': {'Hole': {'count': 0, 'bounding_boxes': []}, 'Nut': {'count': 0, 'bounding_boxes': []}, 'Stud': {'count': 0, 'bounding_boxes': []}, 'Weld Spot': {'count': 0, 'bounding_boxes': []}, 'Nut Backside': {'count': 0, 'bounding_boxes': []}, 'Stud Backside': {'count': 0, 'bounding_boxes': []}, 'C Shape': {'count': 0, 'bounding_boxes': []}}}
    
#     # from test_inference import load_all_models , infernce
#     # yolo_model, defect_model_det, defect_model_cls, class_model_LR, class_model_coating = load_all_models()
    
    
#     # infernce_result  = infernce(images)
#     image = image1
#     [(0, 0.09075508407203961, 0.15201854994927477, 0.04114230477932465, 0.05162894149220652, 50.0), (0, 0.09640206708096656, 0.04804359833302554, 0.015327525309944494, 0.03585343159181007, 50.0), (0, 0.09196515185966682, 0.21010110912800709, 0.020974508318871266, 0.03298515706446526, 50.0)]
#     normalised_absoulte_boxces = [[ 1.9622e-05,    0.023102,    0.016803,      85.468],
#                                 [  8.343e-06  ,  0.033495  ,  0.015944  ,    87.641]]

#     master_labels =[(0,,0.24023878158936218 ,0.5506535947712419, 0.01613423716836257, 0.037581699346405206, 50), 
#                     (0,0.39916101769773377 ,0.5032679738562091, 0.05646983008926909, 0.11274509803921567, 50), 
#                     (0,0.1277024773400331 ,0.5563725490196079, 0.02016779646045326, 0.05228758169934644, 50), 
#                     (0,0.055098410082401406 ,0.5522875816993464, 0.016940949026780734, 0.044117647058823484, 50),
#                     (0,0.03493061362194816 ,0.6102941176470589, 0.008873830442599432, 0.0326797385620915, 50)]
#     infer_cls = [int(0)]
#     # infer_box = [[0.24023878158936218 ,0.5506535947712419, 0.01613423716836257, 0.037581699346405206]]
#     infer_box = []
#     result = inspect(infer_box, infer_cls, image, master_labels
#     )
#     unpredicted_cls, img, min_enclosing_box, bounding_boxes = result
#     print(unpredicted_cls)
#     # cv2.imwrite("/home/jay/catkin_ws/src/vrm_inspection_2.0/src/inspection_result.png", img)
#     # print(result)
    
