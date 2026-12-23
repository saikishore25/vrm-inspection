"""
* @file pylonGrabber.py
* @author Sanyam Bhawsar (sanyam@eternalrobotics.com)
* @brief The PylonCamera class is a wrapper for a Basler camera, providing methods to initialize the camera,
         set the image format, load and save camera configurations, grab images from the camera, and close the camera.
* @version 1.0.0
* @date 2024-04-24
*
* @copyright Copyright (c) 2024
*
* discription :
       The PylonCamera class is designed to simplify the interaction with the Basler camera by providing a higher-level interface.
       It handles the initialization, configuration, and image grabbing tasks.
"""

from pypylon import pylon
import cv2
import time
import os


class PylonCamera:

    def __init__(self, serial_number, nodeFile=None, format_name=None, debug=False):

        print(serial_number)
        print(nodeFile)
        print(format_name)
        print(debug)

        self.serial_number = serial_number
        self.camera, self.capture = self.createFirst()
        self.camera.Open()
        self.converter = pylon.ImageFormatConverter()
        self.debug = debug
        print(f" I am here- {self.serial_number}")

        self.setConversionformat(format_name)

        if nodeFile is not None:
            self.loadCameraConfig(nodeFile)
        self.startgrab()
        self.stopgrab()

    def startgrab(self):
        if not self.camera.IsGrabbing():
            print("Calling for grabbing")
            self.camera.StartGrabbing(pylon.GrabStrategy_LatestImages)

    def stopgrab(self):
        print("Calling for stop grabbing")
        self.camera.StopGrabbing()

    def getCameraModelName(self):
        """
        Returns: the model name of the camera.
        """
        return pylon.CDeviceInfo()

    def camera_connectivity(self):
        """
        Returns: True if the camera is connected.
        """
        return self.camera.IsOpen()

    def setGrabStrategy(self, strategy):

        if strategy == "SingleFrame":
            self.camera.StartGrabbing(pylon.GrabStrategy_OneByOne)
            if self.debug:
                print("Setting grab strategy to SingleFrame")
        elif strategy == "MultiFrame":
            self.camera.StartGrabbing(pylon.GrabStrategy_LatestImages)
            if self.debug:
                print("Setting grab strategy to MultiFrame")
        elif strategy == "Continuous":
            self.camera.StartGrabbing(pylon.GrabStrategy_LatestImageOnly)
            if self.debug:
                print("Setting grab strategy to Continuous")
        else:
            raise ValueError("Invalid grab strategy")
        return True

    def setConversionformat(self, format_name):
        self.converter.OutputPixelFormat = pylon.PixelType_BGR8packed
        if self.debug:
            print("Setting converter format to RGB8")

        self.converter.OutputBitAlignment = pylon.OutputBitAlignment_MsbAligned

    def createFirst(self):

        tlf = pylon.TlFactory.GetInstance()
        print(tlf)
        camera = None
        print(self.serial_number)
        if self.serial_number:
            info = pylon.CDeviceInfo()

            info.SetSerialNumber(self.serial_number)
            print(info)

            camera = pylon.InstantCamera(tlf.CreateFirstDevice(info))
        else:
            camera = pylon.InstantCamera(tlf.CreateFirstDevice(self.device_filter[0]))
        capture = pylon.PylonImage()
        return (camera, capture)

    def loadCameraConfig(self, nodeFile=None):
        if not isinstance(nodeFile, str) and nodeFile is not None:
            raise ValueError("nodeFile must be a string")

        if nodeFile is None:
            nodeFile = str(self.camera.GetDeviceInfo().GetModelName()) + ".pfs"

        if self.debug:
            print("Loading camera's node map from file...")
        pylon.FeaturePersistence.Load(nodeFile, self.camera.GetNodeMap())
        return True

    def saveCameraConfig(self, nodeFile=None):
        if not isinstance(nodeFile, str) and nodeFile is not None:
            raise ValueError("nodeFile must be a string")
        if nodeFile is None:
            nodeFile = str(self.camera.GetDeviceInfo().GetModelName()) + ".pfs"

        print("Saving camera's node map to file...")
        pylon.FeaturePersistence.Save(nodeFile, self.camera.GetNodeMap())
        return True

    @staticmethod
    def getClassAndFilter():
        device_class = "BaslerGigE"
        di = pylon.DeviceInfo()
        di.SetDeviceClass(device_class)
        return device_class, [di]

    def setExposureTo(self, exposure_time):
        if not isinstance(exposure_time, float):
            raise ValueError("exposure_time must be a float")
        self.camera.ExposureTimeAbs.Value = exposure_time
        return True

    def capture_frame(self):
        self.startgrab()

        grabResult = self.camera.RetrieveResult(
            5000000, pylon.TimeoutHandling_ThrowException
        )
        is_captured = True
        while is_captured:
            if grabResult.GrabSucceeded():

                self.capture.AttachGrabResultBuffer(grabResult)
                opencvImage = self.converter.Convert(self.capture).GetArray()
                self.capture.Release()

                if self.debug:
                    print("  ...")
                    print("SizeX: ", grabResult.Width)
                    print("SizeY: ", grabResult.Height)
                    print("value of first pixel: ", opencvImage[0, 0])
                is_captured = True

                self.stopgrab()
                print(f"Captured frame from basler", opencvImage.shape if opencvImage is not None else "No frame")

                return opencvImage
            else:
                print("Error: ", grabResult.ErrorCode, grabResult.ErrorDescription)
                is_captured = False
