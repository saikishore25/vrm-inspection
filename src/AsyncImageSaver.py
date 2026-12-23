import threading
import queue
import cv2
import os
import time
import rospy


class AsyncImageSaver:
    def __init__(self):
        self.queue = queue.Queue(maxsize=200)   # avoid memory explosion
        self.stop_flag = False

        # Start worker thread
        self.worker = threading.Thread(target=self._worker_loop, daemon=True)
        self.worker.start()

    def stop(self):
        """Gracefully stop thread."""
        self.stop_flag = True
        self.worker.join()

    def _worker_loop(self):
        """Background thread for saving images."""
        while not self.stop_flag:
            try:
                item = self.queue.get(timeout=0.2)
            except queue.Empty:
                continue

            image, image_path = item
            if image_path.split(".")[-1] =="jpg":  # ensure jpg format

                try:
                    # Save with 80% quality to reduce file size while maintaining reasonable quality
                    cv2.imwrite(image_path, image,[cv2.IMWRITE_JPEG_QUALITY, 80])
                    rospy.loginfo(f"[AsyncSaver] Saved: {image_path}")
                except Exception as e:
                    rospy.logerr(f"[AsyncSaver] Failed to save {image_path}: {e}")
            else:
                    
                try:
                    cv2.imwrite(image_path, image)
                    rospy.loginfo(f"[AsyncSaver] Saved: {image_path}")
                except Exception as e:
                    rospy.logerr(f"[AsyncSaver] Failed to save {image_path}: {e}")

            self.queue.task_done()
    def save_image(self, image, image_path):
        """Add image to the saving queue."""
        if self.stop_flag:
            rospy.logwarn("[AsyncSaver] Cannot save image, saver is stopped.")
            return

        try:
            # Use put_nowait to avoid blocking if the queue is full
            self.queue.put_nowait((image, image_path))
            rospy.loginfo(f"[AsyncSaver] Queued: {image_path}")
        except queue.Full:
            rospy.logerr(f"[AsyncSaver] Queue is full. Dropping image: {image_path}")
