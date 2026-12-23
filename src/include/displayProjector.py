#!/usr/bin/env python3
import cv2
import numpy as np
import subprocess
import os
import threading

#  -----------------------------------------------------------
# |   MAIN MONITOR (0,0) 1920x1080                           |
# |                                                         |
# |   [OpenCV window is fullscreen BUT MOVED AWAY FROM HERE]|
#  -----------------------------------------------------------
#                          ⇩ moved to (1920,0)
#  -----------------------------------------------------------
# |   PROJECTOR (HDMI-0) 1920x1080                          |
# |                                                         |
# |   [FULLSCREEN WINDOW APPEARS HERE]                      |
# |   Displays image resized/cropped to fit projector       |
#  -----------------------------------------------------------

class DisplayProjector:
    """Handles fullscreen display of images on an HDMI projector."""

    def __init__(
        self, screen_name="HDMI-0", resolution=(1920, 1080), window_name="Projection"
    ):
        self.screen_name = screen_name
        self.resolution = resolution
        self.window_name = window_name

    def check_connection(self):
        """Verify if the HDMI projector is connected."""
        result = subprocess.run(["xrandr", "--query"], capture_output=True, text=True)
        if f"{self.screen_name} connected" not in result.stdout:
            print(f"Error: {self.screen_name} not detected or not active.")
            return False
        return True

    def display(self, image_path, wait_key=0, async_mode=False):
        """
        Display an image fullscreen on the configured HDMI screen.

        Args:
            image_path (str): Path to the image.
            wait_key (int): Time in ms to wait for keypress (0 = wait indefinitely).
            async_mode (bool): If True, display in background thread (non-blocking).
        """
        if async_mode:
            threading.Thread(
                target=self.display, args=(image_path, wait_key, False), daemon=True
            ).start()
            return True

        # Check HDMI connection
        if not self.check_connection():
            return False

        # Check file exists
        if not os.path.exists(image_path):
            print(f"Error: Image not found: {image_path}")
            return False

        # Load image
        img = cv2.imread(image_path)
        if img is None:
            print(f"Error: Cannot load image at {image_path}")
            return False

        # Maintain proper aspect ratio
        target_width, target_height = self.resolution
        h, w = img.shape[:2]

        aspect_img = w / h
        aspect_screen = target_width / target_height

        if aspect_img > aspect_screen:
            new_height = target_height
            new_width = int(aspect_img * new_height)
        else:
            new_width = target_width
            new_height = int(new_width / aspect_img)

        resized = cv2.resize(img, (new_width, new_height), interpolation=cv2.INTER_LINEAR)

        # Center crop to exact screen resolution
        x_start = (new_width - target_width) // 2
        y_start = (new_height - target_height) // 2
        cropped = resized[
            y_start : y_start + target_height,
            x_start : x_start + target_width
        ]

        # Create fullscreen window
        cv2.namedWindow(self.window_name, cv2.WND_PROP_FULLSCREEN)
        cv2.setWindowProperty(self.window_name, cv2.WND_PROP_FULLSCREEN, cv2.WINDOW_FULLSCREEN)

        # Move window to secondary screen (assuming HDMI is located at +1920 offset)
        cv2.moveWindow(self.window_name, 1920, 0)

        # Display image
        cv2.imshow(self.window_name, cropped)
        cv2.waitKey(wait_key)
        cv2.destroyAllWindows()

        print(f"Displayed image on {self.screen_name}: {image_path}")
        return True
