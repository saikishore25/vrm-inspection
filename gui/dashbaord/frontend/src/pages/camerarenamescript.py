import os
import re

BASE_DIR = r"/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/gui/inspected_img"   # 👈 Change this

pattern = re.compile(r"^cam(\d+)$", re.IGNORECASE)


for folder in os.listdir(BASE_DIR):

    old_path = os.path.join(BASE_DIR, folder)

    if not os.path.isdir(old_path):
        continue

    match = pattern.match(folder)

    if not match:
        continue

    cam_number = match.group(1)

    new_name = f"camera_{cam_number}"
    new_path = os.path.join(BASE_DIR, new_name)

    if os.path.exists(new_path):
        print(f"Skipped (already exists): {new_name}")
        continue

    os.rename(old_path, new_path)

    print(f"Renamed: {folder} → {new_name}")


print("Done.")
