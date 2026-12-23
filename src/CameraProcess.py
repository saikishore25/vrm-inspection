import multiprocessing
import time
from include.ipCamHandler import IPCamHandler
from include.simCamHandler import SimCamHandler
import numpy as np 
import cv2
import rospy 



class CameraProcess(multiprocessing.Process):
    def __init__(
        self,
        camera_name,
        rtsp_url,
        ip_address,
        trigger_queue,
        result_queue,
        shared_statuses,
        is_simulated,
        sim_image_path=None,
    ):
        super().__init__()
        self.camera_name = camera_name
        self.rtsp_url = rtsp_url
        self.ip_address = ip_address
        self.trigger_queue = trigger_queue
        self.result_queue = result_queue
        self.shared_statuses = shared_statuses  # Store shared dictionary
        self.is_simulated = is_simulated
        self.sim_image_path = sim_image_path
        self.daemon = True  # Ensure process dies if main node dies
        self.stop = True
        # self.default_image = np.zeros((3840,2160, 3), dtype=np.uint8)
        # self.default_image[:, :] = [0, 255, 0]  # Set to green
        self.default_image = cv2.imread("/home/eternalrobotics/Models/590N_7_20260421-120955.png")

    def run(self):
        # Import Handler INSIDE the process to ensure fresh memory space
        # Assuming IPCamHandler is in include.ipCamHandler
        if self.is_simulated:
            cam_handler = SimCamHandler(self.sim_image_path)
        else:
            cam_handler = IPCamHandler(self.rtsp_url, self.ip_address)
        # Ping check timer
        last_ping_time = time.time()

        while not rospy.is_shutdown():
            if not self.stop:
                break
            
            try:
                # --- Periodic Connectivity Check ---
                if time.time() - last_ping_time > 3:  # Check every 3 seconds
                    if self.is_simulated:
                        is_connected = True
                    else:
                        is_connected = cam_handler.camera_connectivity()

                    # Update the shared status dictionary
                    self.shared_statuses[self.camera_name]["ip_ok"] = is_connected

                    if not is_connected:
                        print(
                            f"Camera {self.camera_name} IP {self.ip_address} is DOWN."
                        )

                    last_ping_time = time.time()
                # 1. Wait for "CAPTURE" command (Blocking wait, consumes 0 CPU)
                command = self.trigger_queue.get()

                if command == "CAPTURE":
                    # 2. Perform the heavy capture
                    # Since this is a separate process, this 2-second blocking
                    # DOES NOT stop the other cameras!
                    start_time = time.time()
                    frame = cam_handler.capture_frame()

                    print(f"[TIME LOG] time taken for capturning the frame is {time.time()-start_time} seconds for camera {self.camera_name}")
                    # 3. Send result back
                    self.result_queue.put((self.camera_name, frame))
                    print(
                        f"Captured frame from {self.camera_name}",)
                elif command == "DEFAULT_IMAGE":
                    start_time = time.time()
                    self.result_queue.put((self.camera_name, self.default_image.copy()))
                    print(f"[TIME LOG] time taken for capturning the frame is {time.time()-start_time} seconds for camera {self.camera_name}")

                    print(
                        f"DEFAULT_IMAGE from {self.camera_name}",)
            except Exception as e:
                # Send None if failed
                self.result_queue.put((self.camera_name, None))
                print(
                    f"Failed to capture frame from {self.camera_name}: {e}"
                )
    def stopLoop(self):
        self.stop = False

if __name__ == "__main__":
    import multiprocessing
    import cv2
    import time

    RTSP_URL = "rtsp://admin:Eternal$12@192.168.1.201:554/live"
    IP_ADDRESS = "192.168.1.201"
    CAMERA_NAME = "camera_1"

    trigger_queue = multiprocessing.Queue()
    result_queue = multiprocessing.Queue()

    manager = multiprocessing.Manager()
    shared_statuses = manager.dict()
    shared_statuses[CAMERA_NAME] = manager.dict({"ip_ok": False})

    cam_process = CameraProcess(
        camera_name=CAMERA_NAME,
        rtsp_url=RTSP_URL,
        ip_address=IP_ADDRESS,
        trigger_queue=trigger_queue,
        result_queue=result_queue,
        shared_statuses=shared_statuses,
        is_simulated=False,
    )
    cam_process.start()

    trigger_queue.put("CAPTURE")

    camera_name, frame = result_queue.get(timeout=15)

    if frame is not None:
        cv2.imwrite("/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/utiltyyyy/test_capture.png", frame, [cv2.IMWRITE_PNG_COMPRESSION, 3])
        print(f"✅ Saved! Shape: {frame.shape}")
    else:
        print("❌ Frame is None")

    cam_process.terminate()


