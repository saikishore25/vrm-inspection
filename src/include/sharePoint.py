#!/usr/bin/env python3
"""
 * @file sharePointLib.py
 * @author Jay Kumar Verma (jverma@eternalrobotics.com)
 * @brief  sharePointlib is sharepoint multipurpose lib that contain varies functionality of upload file , download file , check folder existances and file existances
 * @version 1.0.0
 * @date 05/29/25
 * @copyright Copyright (c) 2024
"""
import subprocess
import sys
import os
import json
from office365.runtime.auth.client_credential import ClientCredential
from office365.sharepoint.client_context import ClientContext
from office365.sharepoint.files.file import File
from office365.sharepoint.folders.folder import Folder
from office365.sharepoint.client_context import ClientContext
from office365.runtime.client_request_exception import ClientRequestException
import io
import numpy as np
import cv2


class SharePoint():
    def __init__(self,library_name,sp_key_bin_path:str):


        # output = subprocess.check_output([sp_key_bin_path])  # use "dist\\myclass_bin.exe" on Windows
        # self.keys = json.loads(output.decode())
        self.keys = {'TENANT_NAME': 'eternalroboticspvtltd',
                     'SITE_NAME': 'Hypervise', 
                     'CLIENT_ID': 'a58f99c6-a079-4703-9ad5-f61cf5e5b201', 
                     'CLIENT_SECRET': 'Ry5UOFF+Lk5UNVU0bXVxNVhqUkNmdlBkeUN4a1lxSHRDUjdKS2JZSw=='}
        print(self.keys)
        

        SITE_URL = "https://"+str(self.keys["TENANT_NAME"])+".sharepoint.com/sites/"+str(self.keys["SITE_NAME"])
        
        self.connect(self.keys["TENANT_NAME"],self.keys["SITE_NAME"],self.keys["CLIENT_ID"],self.keys["CLIENT_SECRET"],SITE_URL,library_name)

    def connect(self,tenant_name,site_name,client_id,client_secret,site_url,library_name):
        """Function is to intialize the sharepoint object and the create the connection  

        Args:
            tenant_name (string): tenant name
            site_name (string): site name 
            client_id (string): client id 
            client_secret (String): client secret key
            site_url (String): site url
            library_name (String): libeary name basically folder path 
        """
        credentials = ClientCredential(client_id, client_secret)
        self.ctx = ClientContext(site_url).with_credentials(credentials)
        if self.ctx is not None:

            # target_folder = self.ctx.web.lists.get_by_title(library_name).root_folder
            # new_folder_name = "MyNewFolder"
            # target_folder.folders.add(new_folder_name)
            # self.ctx.execute_query()
            return True
        else:
            return False
        
    def validate_folder_exists(self, folder_server_relative_url):
        """
        Validate that the specified folder exists. Returns the folder if it exists,
        or None if it doesn't.
        """
        # try:
        folder = self.ctx.web.get_folder_by_server_relative_url(folder_server_relative_url)
        self.ctx.load(folder)
        self.ctx.execute_query()
        return folder
    
        # except Exception as e:
        #     return None
    def validate_file_exists(self, file_server_relative_url):
        """function will check the file exist or not in share point

        Args:
            file_server_relative_url (String): relative file path 
        """
        file = self.ctx.web.get_file_by_server_relative_path(file_server_relative_url)
        self.ctx.load(file)
        self.ctx.execute_query()
        return file
        
    def upload_file(self, local_file_path, server_relative_file_url):
        """
        Uploads a file to SharePoint using chunked upload (in case of large files).
        """
        file_size = os.path.getsize(local_file_path)
        with open(local_file_path, "rb") as file:
            file_content = file.read()

        # Create an upload session (this is useful for large files)
        target_folder = self.ctx.web.get_folder_by_server_relative_url(server_relative_file_url)
        file_name = os.path.basename(local_file_path)

        # Upload file to SharePoint
        target_file = target_folder.upload_file(file_name, file_content)
        self.ctx.execute_query()

        print(f"Uploaded file '{file_name}' to '{server_relative_file_url}'.")
    def uploadFolder(self,local_file_path,server_relative_file_url):
        """Function is for to upload the folder 

        Args:
            local_file_path (str): folder path to upload 
            server_relative_file_url (_type_): _description_
        """
        return 

    def folder_exists(self, folder_url: str) -> bool:
        """
        Checks whether a folder exists in SharePoint.

        :param ctx: SharePoint ClientContext object
        :param folder_url: Relative URL of the folder (e.g., "Shared Documents/myfolder")
        :return: True if folder exists, False otherwise
        """
        try:
            folder = self.ctx.web.get_folder_by_server_relative_url(folder_url)
            self.ctx.load(folder)
            self.ctx.execute_query()
            return True
        except Exception as e:
            # print(str(e))
            if "File Not Found." in str(e):
                return False
            raise 
    def file_exists(self, file_url: str) -> bool:
        """
        Checks whether a file exists in SharePoint.

        :param ctx: SharePoint ClientContext object
        :param file_url: Server-relative URL of the file (e.g., "/sites/site/Shared Documents/file.txt")
        :return: True if file exists, False otherwise
        """
        try:
            file = self.ctx.web.get_file_by_server_relative_url(file_url)
            self.ctx.load(file)
            self.ctx.execute_query()
            return True
        except ClientRequestException as e:
            if "File Not Found" in str(e):
                return False
            raise 

    def list_files_in_folder(self, folder_url: str) -> list:
        """
        Lists the file names in a SharePoint folder.

        :param folder_url: Server-relative URL of the folder (e.g., "/sites/site/Shared Documents/folder")
        :return: List of file names in the folder
        """
        try:
            folder = self.ctx.web.get_folder_by_server_relative_url(folder_url)
            files = folder.files
            self.ctx.load(files)
            self.ctx.execute_query()
            return [file.properties["Name"] for file in files]
        except ClientRequestException as e:
            if "File Not Found" in str(e):
                print("❌ Folder not found.")
                return []
            raise
    def list_files_and_folders_in_folder(self, folder_url: str) -> dict:
        """
        Lists file and subfolder names in a SharePoint folder.

        :param folder_url: Server-relative URL of the folder (e.g., "/sites/site/Shared Documents/folder")
        :return: Dictionary with 'files' and 'folders' keys
        """
        try:
            folder = self.ctx.web.get_folder_by_server_relative_url(folder_url)
            
            # Load both files and subfolders
            files = folder.files
            folders = folder.folders
            self.ctx.load(files)
            self.ctx.load(folders)
            self.ctx.execute_query()

            file_names = [file.properties["Name"] for file in files]
            folder_names = [subfolder.properties["Name"] for subfolder in folders]

            return {
                "files": file_names,
                "folders": folder_names
            }

        except ClientRequestException as e:
            if "File Not Found" in str(e):
                print("❌ Folder not found.")
                return {
                    "files": [],
                    "folders": []
                }
            raise



    def sync_folder_to_sharepoint(self, local_folder: str, sp_folder_url: str):
        """
        Syncs a local folder (with all subfolders/files) to a SharePoint folder.

        :param local_folder: Path to the local folder (e.g., "C:/path/to/folder")
        :param sp_folder_url: Server-relative URL of the SharePoint folder (e.g., "/sites/yoursite/Shared Documents/folder")
        """
        for root, dirs, files in os.walk(local_folder):
            rel_path = os.path.relpath(root, local_folder).replace("\\", "/")
            current_sp_folder_url = f"{sp_folder_url}/{rel_path}" if rel_path != "." else sp_folder_url

            # Ensure the folder exists
            if not self.folder_exists(current_sp_folder_url):
                print(f"📁 Creating folder: {current_sp_folder_url}")
                parent_url = os.path.dirname(current_sp_folder_url).replace("\\", "/")
                folder_name = os.path.basename(current_sp_folder_url)
                parent_folder = self.ctx.web.get_folder_by_server_relative_url(parent_url)
                parent_folder.folders.add(folder_name)
                self.ctx.execute_query()

            # Get list of existing files in the target folder
            existing_files = self.list_files_in_folder(current_sp_folder_url)

            for file_name in files:
                if file_name in existing_files:
                    print(f"✅ Skipping (already exists): {file_name}")
                    continue

                local_file_path = os.path.join(root, file_name)
                print(f"⬆️ Uploading: {file_name} → {current_sp_folder_url}")
                target_folder = self.ctx.web.get_folder_by_server_relative_url(current_sp_folder_url)
                try:
                    with open(local_file_path, "rb") as file_obj:
                        target_folder.upload_file(file_name, file_obj.read()).execute_query()
                except Exception as e:
                    print(f"❌ Failed to upload {file_name}: {e}")
                    pass
                    
    def download_folder_recursive(self, sharepoint_folder_url: str, local_folder_path: str):
        """
        Recursively downloads all files and subfolders from a SharePoint folder.

        :param sharepoint_folder_url: Server-relative URL of the SharePoint folder
        :param local_folder_path: Local folder path to download into
        """
        try:
            folder = self.ctx.web.get_folder_by_server_relative_url(sharepoint_folder_url)
            self.ctx.load(folder)
            self.ctx.execute_query()

            if not os.path.exists(local_folder_path):
                os.makedirs(local_folder_path)

            # Download all files in the current folder
            files = folder.files
            self.ctx.load(files)
            self.ctx.execute_query()

            for file in files:
                file_name = file.properties["Name"]
                local_file_path = os.path.join(local_folder_path, file_name)
                with open(local_file_path, "wb") as f:
                    file.download(f).execute_query()
                    print(f"📥 Downloaded: {file_name}")

            # Recursively handle subfolders
            sub_folders = folder.folders
            self.ctx.load(sub_folders)
            self.ctx.execute_query()

            for sub_folder in sub_folders:
                sub_folder_name = sub_folder.properties["Name"]
                sub_folder_url = f"{sharepoint_folder_url}/{sub_folder_name}"
                sub_local_path = os.path.join(local_folder_path, sub_folder_name)

                # Recursive call
                self.download_folder_recursive(sub_folder_url, sub_local_path)

        except Exception as e:
            print(f"❌ Error downloading folder '{sharepoint_folder_url}': {e}")
    def download_cv2_image(self, file_url: str):
        """
        Downloads an image from SharePoint and returns it as a cv2 image (NumPy array),
        without saving it to disk.

        Args:
            file_url (str): Server-relative URL of the image file (e.g., '/sites/yourSite/Shared Documents/folder/image.jpg')

        Returns:
            np.ndarray or None: The decoded OpenCV image, or None if download/decoding fails.
        """
        # file_url = self.keys["SITE_URL"] +"/"+self.library_name 
        try:
            file = self.ctx.web.get_file_by_server_relative_url(file_url)
            stream = io.BytesIO()
            file.download(stream).execute_query()
            stream.seek(0)

            byte_array = np.frombuffer(stream.read(), dtype=np.uint8)
            image = cv2.imdecode(byte_array, cv2.IMREAD_COLOR)
            return image
        except Exception as e:
            print(f"❌ Failed to download or decode image: {e}")
            return None


if __name__ == "__main__":

    LIBRARY_NAME = "Shared Documents"
    share_point = SharePoint(LIBRARY_NAME,"/home/jay/Documents/scripts/dist/SP_KEY")
    # sp_path = "VRM2.0/data_collection/Data_preparation_for_24parts/P113990/camera_1"
    # sp_path = "VRM2.0/data_collection/ANAMOLY_JAY/Camera_2_ng" IPC_whole_data_collection
    sp_path = "VRM2.0/IPC_whole_data_collection" 
    folder_url = f"{LIBRARY_NAME}/{sp_path.strip('/')}"
    print(folder_url)
    # exist = share_point.list_files_and_folders_in_folder(folder_url=folder_url)
    # print(exist)
    # img = share_point.download_cv2_image(folder_url)
    # cv2.imwrite("test.png", img)
    share_point.sync_folder_to_sharepoint("/home/eternalrobotics/catkin_ws/src/vrm_inspection_2.0/data/data_collection",folder_url)
    # share_point.download_folder_recursive(folder_url,"/home/jay/Videos/test_123")
