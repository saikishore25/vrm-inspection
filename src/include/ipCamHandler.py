import cv2
import subprocess
import platform



class IPCamHandler:
    def __init__(self, rtsp_url, ip):
        """
        Initialize IPCamera with a direct RTSP URL.
        """
        self.rtsp_url = rtsp_url
        self.ip = ip
        # self.cap = cv2.VideoCapture(self.rtsp_url, cv2.CAP_FFMPEG)
        self.cap = None

    def ping_ip(self, ip_address, count=1, timeout=1000):
        """
        Ping an IP address to check connectivity.
        """
        param_count = "-n" if platform.system().lower() == "windows" else "-c"
        param_timeout = "-w" if platform.system().lower() == "windows" else "-W"

        try:
            result = subprocess.run(
                [
                    "ping",
                    param_count,
                    str(count),
                    param_timeout,
                    str(timeout),
                    ip_address,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return result.returncode == 0
        except Exception as e:
            print(f"Error: {e}")
            return False

    def camera_connectivity(self):
        return self.ping_ip(self.ip, count=1, timeout=200)

    def capture_frame(self):
        """
        Capture a single fresh frame from the RTSP stream.
        Always reopens the stream to avoid stale buffers.
        """
        cap = cv2.VideoCapture(self.rtsp_url, cv2.CAP_FFMPEG)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 0)

        if not cap.isOpened():
            print(f"Error: Cannot open RTSP stream {self.ip}")
            return None

        for _ in range(1):
            ret, frame = cap.read()
            if not ret:
                return None

        if not ret or frame is None:
            print(f"Error: Failed to read frame from {self.ip}")
            frame = None

        cap.release()
        print(
            f"Captured frame from {self.ip}",
            frame.shape if frame is not None else "No frame",
        )
        return frame

    def release(self):
        """
        Release the VideoCapture object.
        """
        if self.cap and self.cap.isOpened():
            self.cap.release()


