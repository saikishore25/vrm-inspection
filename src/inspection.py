#!/usr/bin/env python3
"""
File: inspection.py
Version: 1.0.0
Author: Umang G. Patel (u.patel@eternalrobotics.com)
Date: 2022-08-26
Copyright (c) 2024, Eternal Robotics. All rights reserved.
Description: This file contains the functions for performing inspection.
"""
import cv2
import numpy as np
# from constant import PX_TOLERANCE_MATCHING, PX_TOLERANCE_ENCLOSING
from scipy.optimize import linear_sum_assignment
from collections import defaultdict

# Set the seed for reproducibility
class_colors_map = [
    (255, 0, 0),  # hole 0
    (255, 255, 255),
    (255, 255, 255),
    (255, 255, 255),
    (0, 255, 0),  # weld spot 4
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75),
    (130, 0, 75)
]
 


def getIOUWithMaster(master_box, boxb, height, width):
    """
    Calculate the intersection over union (IoU) between a master box and a boxb.

    Parameters
    ----------
    master_box : tuple
        A tuple of (class, x, y, w, h) representing the master box.
    boxb : tuple
        A tuple of (class, x, y, w, h) representing the boxb.
    height : int
        The height of the image.
    width : int
        The width of the image.

    Returns
    -------
    iou : float
        The intersection over union (IoU) between the master box and boxb.
    """
    cls1, x_b1, y_b1, w_b1, h_b1, tolerance = master_box
    cls2, x_b2, y_b2, w_b2, h_b2 = boxb
    tolerance = 0.1
    x_b1, y_b1, w_b1, h_b1 = x_b1 * width, y_b1 * height, w_b1 * width, h_b1 * height
    x_b2, y_b2, w_b2, h_b2 = x_b2 * width, y_b2 * height, w_b2 * width, h_b2 * height
    if cls1 != cls2:
        return 0

    # Calculate area of each bounding box
    area_box1 = w_b1 * h_b1
    area_box2 = w_b2 * h_b2

    w_b1 = w_b1 * (1 + tolerance)
    h_b1 = h_b1 * (1 + tolerance)

    x1_b1 = x_b1 - w_b1 // 2
    x2_b1 = x_b1 + w_b1 // 2
    y1_b1 = y_b1 - h_b1 // 2
    y2_b1 = y_b1 + h_b1 // 2

    x1_b2 = x_b2 - w_b2 // 2
    x2_b2 = x_b2 + w_b2 // 2
    y1_b2 = y_b2 - h_b2 // 2
    y2_b2 = y_b2 + h_b2 // 2

    #     if not is_prediction_match[i]:
    #         bbox = np.insert(boxes[i], 0, cls[i])
    #         img = drawBBox(img, bbox, (0, 255, 255), 5)  # yellow
    # Calculate intersection coordinates
    x1_intersect = max(x1_b1, x1_b2)
    y1_intersect = max(y1_b1, y1_b2)
    x2_intersect = min(x2_b1, x2_b2)
    y2_intersect = min(y2_b1, y2_b2)

    # Calculate area of intersection
    intersection_area = max(0, x2_intersect - x1_intersect) * max(
        0, y2_intersect - y1_intersect
    )

    # Calculate union area
    union_area = area_box1 + area_box2 - intersection_area

    # Calculate IoU
    iou = intersection_area / union_area

    # if debug:
    #     print("box1", boxa)
    #     print("box2", boxb)
    #     print("x1_intersect", x1_intersect)
    #     print("y1_intersect", y1_intersect)
    #     print("x2_intersect", x2_intersect)
    #     print("y2_intersect", y2_intersect)
    #     print("intersection_area", intersection_area)
    #     print("area_box1", area_box1)
    #     print("area_box2", area_box2)
    #     print("union_area", union_area)
    #     print("iou", iou)
    return iou


def generateDefaultCamViewImage(
    text, width=4024, height=3036, font_scale=20, font_thickness=50
):
    # Create a white image
    """
    Generate a default camera view image with given text.

    Parameters
    ----------
    text : str
        The text to be written on the image.
    width : int, optional
        The width of the image. Defaults to 4024.
    height : int, optional
        The height of the image. Defaults to 3036.
    font_scale : int, optional
        The scale of the font. Defaults to 20.
    font_thickness : int, optional
        The thickness of the font. Defaults to 50.

    Returns
    -------
    image : numpy.ndarray
        The generated image.
    """
    image = np.ones((height, width, 3), dtype=np.uint8) * 255

    # Get text size
    text_size = cv2.getTextSize(
        text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thickness
    )[0]

    # Calculate text position for centering
    text_x = (width - text_size[0]) // 2
    text_y = (height + text_size[1]) // 2

    # Add text to the image
    cv2.putText(
        image,
        text,
        (text_x, text_y),
        cv2.FONT_HERSHEY_SIMPLEX,
        font_scale,
        (0, 0, 0),
        font_thickness,
    )

    return image


def drawBBox(
    img, bbox, color, thickness, auto_color=False, label=None, master_box=False
):
    """
    Draw a bounding box on an image.

    Parameters
    ----------
    img : numpy.ndarray
        The image to draw on.
    bbox : tuple
        A tuple of (class, x, y, w, h) representing the bounding box.
    color : tuple
        A tuple of (R, G, B) representing the color of the bounding box.
    thickness : int
        The thickness of the bounding box.
    auto_color : bool, optional
        If True, use the color corresponding to the class index.
        Defaults to False.
    label : str, optional
        The label to be written on the bounding box.
        Defaults to None.
    master_box : bool, optional
        If True, add a pixel tolerance to the bounding box for better
        visualization. Defaults to False.

    Returns
    -------
    image : numpy.ndarray
        The image with the bounding box drawn.
    """
    height, width, _ = img.shape
    if len(bbox) == 6:
        cls, x, y, w, h, tolerance = bbox
        w = w * (1 + tolerance)
        h = h * (1 + tolerance)
    else:
        cls, x, y, w, h = bbox

    x = (x - w / 2) * width
    y = (y - h / 2) * height
    w *= width
    h *= height

    x, y, w, h = int(x), int(y), int(w), int(h)
    if auto_color:
        color = class_colors_map[int(cls)]
    img = cv2.rectangle(img, (x, y), (x + w, y + h), color, thickness)
    if label is not None:
        cv2.putText(
            img, str(label), (x, y - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2
        )

    return img


def getEnclosingRectangle(bboxes, img_shape, tolerance=0):
    """
    Get the minimal enclosing rectangle for a set of bounding boxes.

    Parameters
    ----------
    bboxes : list of tuples
        Each tuple contains (class, x, y, w, h) representing the bounding box.
    img_shape : tuple
        The shape of the image (height, width, channels).

    Returns
    -------
    enclosing_rect : tuple
        A tuple (x_min, y_min, x_max, y_max) representing the enclosing rectangle.
    """
    height, width, _ = img_shape
    x_min, y_min, x_max, y_max = (
        float("inf"),
        float("inf"),
        float("-inf"),
        float("-inf"),
    )

    if len(bboxes) == 0:
        return (0, 0, width, height)

    for _, x, y, w, h, _ in bboxes:
        # Convert relative coordinates to absolute pixel coordinates
        abs_x = (x - w / 2) * width
        abs_y = (y - h / 2) * height
        abs_w = w * width
        abs_h = h * height

        x1 = abs_x
        y1 = abs_y
        x2 = abs_x + abs_w
        y2 = abs_y + abs_h

        x_min = min(x_min, x1)
        y_min = min(y_min, y1)
        x_max = max(x_max, x2)
        y_max = max(y_max, y2)

    # Clip to the image boundaries
    x_min = max(0, int(x_min - tolerance))
    y_min = max(0, int(y_min - tolerance))
    x_max = min(width - 1, int(x_max + tolerance))
    y_max = min(height - 1, int(y_max + tolerance))

    return (x_min, y_min, (x_max - x_min), (y_max - y_min))
# funcction  that will calculate the area btw inferce and master box and check if 
# it was in given threshold or not and return 
def checkIfBoxAreInTolerance(master_box, testing_box, height, width, tolerance=0):

    tolerance_class_wise = {  0: [.79,1.2],    #  0: 'hole',
                              1: [.9,1.1],              #  1: 'nut', 
                              2: [.8,1.1],          #  2: 'stud', 
                              3 : [.9,1.1],         #  3: 'weld_spot', 
                              4: [.9,1.1] ,           #  4: 'nut_backside', 
                              5: [.9,1.1] ,           #  5: 'stud_backside',
                              6: [.9,1.1]          #  6: 'c_shape'}
    
    }
    # Extract coordinates from master and testing boxes
    # if tolerance == 0:
    master_cls, mx, my, mw, mh,tolerance = master_box
    test_cls, tx, ty, tw, th = testing_box
    if float(tolerance) == 0.0:
        tolerance = 50
    # else:
    #     master_cls, mx, my, mw, mh = master_box
    #     test_cls, tx, ty, tw, th = testing_box

    # Convert relative coordinates to absolute pixel coordinates
    mx = (mx - mw / 2) * width
    my = (my - mh / 2) * height
    mw *= width
    mh *= height

    tx = (tx - tw / 2) * width
    ty = (ty - th / 2) * height
    tw *= width
    th *= height

    # Calculate intersection area
    x1 = max(mx, tx)
    y1 = max(my, ty)
    x2 = min(mx + mw, tx + tw)
    y2 = min(my + mh, ty + th)

    # if x1 < x2 and y1 < y2:
    #     intersection_area = (x2 - x1) * (y2 - y1)
    #     master_area = mw * mh
    #     if master_area > 0:
    #         ratio = intersection_area / master_area
    #         return ratio > 0.5# If intersection is more than 90% of the master box area
    area_ration = float((tw*th )/(mw*mh))
    # print(f"class id is {master_cls}")
    # print(f"tolerance Value is {tolerance}")
    # print(f"ration is {area_ration}")
    # print(f"measuring tolarance  is  {tolerance/100} and {((100 - tolerance) + 100)/100:}")
    
    
    if tolerance/100 < area_ration < ((100 - tolerance) + 100)/100:
        return True
        
    return False
def centroid_from_multiple_xywh(boxes,img_w,img_h):
    """
    boxes: list of boxes in (x, y, w, h) format
    returns: centroid (cx, cy)
    """
    sum_x = 0
    sum_y = 0


    for x, y, w, h in boxes:
        cx = x * img_w
        cy = y* img_h
        sum_x += cx
        sum_y += cy

    cx_final = sum_x / len(boxes)
    cy_final = sum_y / len(boxes)

    return cx_final, cy_final


def inspect(results_boxes, results_cls, img, master_labels):
    """
    Perform object detection on a given image and compare the results with the master labels.

    Parameters
    ----------
    results : tuple
        The output of the object detection model.
    img : numpy.ndarray
        The input image.
    master_labels : list
        A list of tuples representing the master labels.

    Returns
    -------
    unpredicted_cls : list
        A list of class indices of the unpredicted master boxes.
    img : numpy.ndarray
        The input image with bounding boxes drawn.
    """
    # print("Got results", len(results_boxes))
    bounding_boxes = {
        "hole": {"ok": [], "ng": []},
        "nut": {"ok": [], "ng": []},
        "stud": {"ok": [], "ng": []},
        "weld_spot": {"ok": [], "ng": []},
        "nut_backside": {"ok": [], "ng": []},
        "stud_backside": {"ok": [], "ng": []},
        "c_shape": {"ok": [], "ng": []},
    }
    class_to_category = {0: 'hole', 
                            1: 'nut',
                            2: 'stud', 
                            3: 'weld_spot', 
                            4: 'nut_backside', 
                            5: 'stud_backside',
                            6: 'c_shape', 
                            7: 'tack_welding'}
    ignore_class = [3,6]
    unpredicted_cls = []
    min_enclosing_box = []
    predicted = []
    master_match = []
    master_labels = [(c,x,y,w,h,t) for c,x,y,w,h,t in master_labels if c not in ignore_class]
    
    num_master_boxes = len(master_labels)
    # print("master_labels", master_labels)
    is_ith_master_box_matched = [False] * num_master_boxes
    master_boxes = [tuple(box) for box in master_labels]
    is_prediction_match = [False] * len(results_boxes)
    height, width, _ = img.shape
    
    box_index_ng = []
    if len(results_boxes) > 0:
        cls, boxes = results_cls, results_boxes
        predicted = []
        master_match = []
        master_boxes = [tuple(box) for box in master_labels]
        testing_boxes = [(int(c), *tuple(box)) for c, box in zip(cls, boxes)]

        # Compute IOU scores between all pairs of bounding boxes
        iou_scores = defaultdict(dict)
        for master_box in master_boxes:
            for testing_box in testing_boxes:
                iou = getIOUWithMaster(master_box, testing_box, height, width)
                iou_scores[master_box][testing_box] = iou

        # print("iouuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu")
        # print(iou_scores)
        # for k,v in iou_scores.items():
        #     # print(k)
        #     for k2, v2 in v.items():
        #         print(k2)
        #         # print(v2)
        # # print("iouuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu")
        

        num_master_boxes = len(master_boxes)
        num_testing_boxes = len(testing_boxes)
        cost_matrix = np.zeros((num_master_boxes, num_testing_boxes))

        for i, master_box in enumerate(master_boxes):
            for j, testing_box in enumerate(testing_boxes):
                iou = iou_scores[master_box][testing_box]
                if iou == 0:  # Handle cases where IOU is 0
                    cost_matrix[i, j] = 1000  # Assign a very large value
                else:
                    # Negate the IOU score for other cases
                    cost_matrix[i, j] = -iou

        # Apply Hungarian Algorithm to find optimal assignment
        row_ind, col_ind = linear_sum_assignment(cost_matrix)
        # print(f"row_ind: {row_ind}, col_ind: {col_ind}, cost_matrix: {cost_matrix}")
        is_ith_master_box_matched = [False] * num_master_boxes
        is_prediction_match = [False] * num_testing_boxes
        for i, j in zip(row_ind, col_ind):
            if cost_matrix[i, j] != 1000:
                is_ith_master_box_matched[i] = True
                master_match.append(master_boxes[i])
                predicted.append(testing_boxes[j])
                box_index_ng.append(j)
                is_prediction_match[j] = True
        #area ofv bounding box =  
        # print("master_matching box ", is_ith_master_box_matched)
        # print("is predicted matching ", is_prediction_match)
        # print("predicted ", predicted)
        # print("master_boxes ", master_match)
        area_check_result = [checkIfBoxAreInTolerance(ms_box,pre_box,height, width) for ms_box, pre_box in zip(master_match, predicted)]
        # # centroid classifictation 
        # if not (False in is_ith_master_box_matched):
        #     master_centroid = centroid_from_multiple_xywh([box[1:5] for box in master_match],width,height)
        #     predicted_centroid = centroid_from_multiple_xywh([box[1:5] for box in predicted],width,height)
        #     distance = np.sqrt((master_centroid[0] - predicted_centroid[0]) ** 2 + (master_centroid[1] - predicted_centroid[1]) ** 2)
        #     print(f"Centroid distance: {distance}")
        
        
        
        # print("area check result ", area_check_result)
        # print("box_index_ng", box_index_ng)
    bounding_boxes_ids = {"OK": [], "NG": []}
    for idx, bbox in enumerate(predicted):
        # print(bounding_boxes)
        cls, x, y, w, h = bbox
        if area_check_result[idx]:
            # img = drawBBox(img, bbox, (0, 255, 0), 5, auto_color=True)
            # bounding_boxes[class_to_category[cls]]["ok"].append(
            #     {"x": x, "y": y, "width": w, "height": h}
            # ) 
            # box_index_ng[idx] = -1
            bounding_boxes_ids["OK"].append(box_index_ng[idx])
        else:
            bounding_boxes_ids["NG"].append(box_index_ng[idx])

            # print("hellow")
            unpredicted_cls.append(cls)
            # bounding_boxes[class_to_category[cls]]["ng"].append(
            #     {"x": x, "y": y, "width": w, "height": h}
            # )
            
    for idx, is_match in enumerate(is_ith_master_box_matched):
        # print(f"result is not match {is_match}")
        if not is_match:
            bbox = master_boxes[idx]
            # img = drawBBox(img, bbox, (0, 0, 255), 5)  # red
            unpredicted_cls.append(bbox[0])
            cls, x, y, w, h, tolerance = bbox
            w = w * (1 + .1)
            h = h * (1 + .1)
            bounding_boxes[class_to_category[cls]]["ng"].append(
                {"x": x, "y": y, "width": w, "height": h}
            )
    
    return unpredicted_cls, bounding_boxes ,bounding_boxes_ids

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
    
