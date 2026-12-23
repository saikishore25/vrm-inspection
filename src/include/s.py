import os
import shutil

# --- Paths ---
SRC_BASE = "/Public/Master_Images"  # Source directory with camera_1 → camera_9
DEST_BASE = "/catkin_ws/src/vrm_inspection_2.0/parts_ref"  # Destination directory with camera_1 → camera_9

# --- Parts list ---
parts_list = """
W50120N
W501220N
W501230N
W50130N
W50140N
W5014430
W501480N
W601101N
W6011350
W601150N
W6011670N
W6011680N
W60119000
W6011930N
W601241N
W601260N
W601270N
W601280N
W6013100N
W6013320N
W601450N
W601830N
W601930N
W601940N
W601950N
W601960N
W601990N
Z00100N
"""

# Remove duplicates and add ".png"
parts = list({part.strip() + ".png" for part in parts_list.strip().splitlines() if part.strip()})

# --- Function to copy parts ---
def copy_parts(src_base, dest_base, parts):
    for cam_num in range(1, 10):  # camera_1 to camera_9
        camera_name = f"camera_{cam_num}"
        src_cam = os.path.join(src_base, camera_name)
        dest_cam = os.path.join(dest_base, camera_name)

        if not os.path.isdir(src_cam):
            print(f"❌ Missing source folder: {src_cam}")
            continue
        if not os.path.isdir(dest_cam):
            print(f"❌ Missing destination folder: {dest_cam}")
            continue

        for filename in parts:
            src_img = os.path.join(src_cam, filename)
            dest_img = os.path.join(dest_cam, filename)

            if os.path.exists(src_img):
                shutil.copy(src_img, dest_img)
                print(f"Copied {src_img} → {dest_img}")
            else:
                print(f"⚠️ Missing image: {src_img}")

# --- Run the function ---
copy_parts(SRC_BASE, DEST_BASE, parts)
