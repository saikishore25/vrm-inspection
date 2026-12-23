from ultralytics import YOLO
import cv2 
import os 
part_loca_model_path ="/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/nn/run_file_part/weights/best.pt"
# part_loca_model_path = "/home/jay/Downloads/best_part_iden_260326.pt"

image_folder_path  = "/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/data/data_collection/S2011590/2026-04-25/2026-04-25_13-38-51-639/camera_8"
croped_img_save_path = image_folder_path + "_croped_images"
os.makedirs(croped_img_save_path, exist_ok=True)

part_location_model= YOLO(part_loca_model_path)
result_list = []

for image_name in os.listdir(image_folder_path):
    image_path = os.path.join(image_folder_path, image_name)
    image = cv2.imread(image_path)
    part_det = part_location_model.predict(image,conf = 0.3,iou=0.3,imgsz = 640,max_det = 1,device = "cuda")[0]
    for box in part_det.boxes.xyxy:
        x1, y1, x2, y2 = map(int, box)
        crop = image[y1:y2, x1:x2]
        save_path = os.path.join(croped_img_save_path, f"crop_{image_name}")
        cv2.imwrite(save_path, crop)
        print(f"Saved cropped part to: {save_path}")
    

