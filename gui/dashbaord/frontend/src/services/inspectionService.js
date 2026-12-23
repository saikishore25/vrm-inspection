import axios from 'axios';

const hostname = window.location.hostname
const ip_address = process.env.REACT_APP_REACT_IP_ADDRESS
const backend_port = process.env.REACT_APP_REACT_BACKEND_PORT
export const baseURL = `http://${hostname ?? ip_address ?? 'localhost'}:${backend_port ?? 5000}`;

export function LogoutApi() {
  return axios.post(`${baseURL}/api/users/logout`,{},{withCredentials:true})
}

export function LoginApi(data) {
  return axios.post(`${baseURL}/api/users/login`,data,{withCredentials:true})
}

export function AuthorizeApi(token) {
  return axios.get(`${baseURL}/api/users/myprofile`,{
    headers: {
      'x-token': token
    }
  })
}

export function RefreshTokenApi() {
  return axios.post(`${baseURL}/api/users/refreshtoken`,{}, {
            withCredentials: true 
        });
}

export function GetMasterDataApi(data){
  return axios.post(`${baseURL}/api/inspection/getmasterdata`,data)
}

export function OverviewTotalInspectionsApi(data) {
  return axios.post(`${baseURL}/api/overview/totalinspections`, data)
}

export function OverviewRecentInspectionsApi(data) {
  return axios.post(`${baseURL}/api/overview/recentinspections`, data)
}

export function AnalyticsTotalInspectionsApi(data) {
  return axios.post(`${baseURL}/api/analytics/totalinspections`, data)
}

export function AnalyticsFetchModelsApi(){
  return axios.get(`${baseURL}/api/analytics/models`)
}

export function AnalyticsDailyInspectionsApi(data){
  return axios.post(`${baseURL}/api/analytics/dailyinspections`, data)
}

export function ReportsInspectionsApi(data){
  return axios.post(`${baseURL}/api/reports`, data)
}

export function ImageCamApi(cam,id){
  return `${baseURL}/api/inspectionimages/${cam}/${id}`
}

export function InspectionResultApi(data){
  return axios.post(`${baseURL}/api/inspection/insert_detections`, data)
}

export function PastInspectionsApi(data){
  return axios.post(`${baseURL}/api/inspection/pastinspections`,data)
}

export function UploadImagesApi(data) {
  return axios.post(`${baseURL}/api/inspection/uploadimages`,data);
}

export function AddBatteryApi(data,token){
  return axios.post(`${baseURL}/api/configure/addbattery`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function EditBatteryApi(data,token){
  return axios.post(`${baseURL}/api/configure/editbattery`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function DeleteBatteryApi(data,token){
  return axios.post(`${baseURL}/api/configure/deletebattery`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function GetBatteriesApi(token){
  return axios.get(`${baseURL}/api/configure/getbatteries`,{
    headers: {
      'x-token': token
    }
  })
}

export function CompareElementNumberApi(data){
  return axios.post(`${baseURL}/api/inspection/compareelementnumber`,data)
}

export function GetMasterListApi(data){
  return axios.post(`${baseURL}/api/inspection/getmasterlist`,data)
}

export function GetShiftsApi(token){
  return axios.get(`${baseURL}/api/configure/getshifts`,{
    headers: {
      'x-token': token
    }
  })
}

export function GetUsersApi(token){
  return axios.get(`${baseURL}/api/configure/userslist`,{
    headers: {
      'x-token': token
    }
  })
}

export function AddUsersApi(data,token){
  return axios.post(`${baseURL}/api/configure/adduser`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function EditUsersApi(data,token){
  return axios.post(`${baseURL}/api/configure/edituser`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function DeleteUsersApi(data,token){
  return axios.post(`${baseURL}/api/configure/deleteuser`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function EditShiftsApi(data,token){
  return axios.post(`${baseURL}/api/configure/updateshifts`,data,{
    headers: {
      'x-token': token
    }
  })
}

export function GetInspectionsApi(title,data){
  return axios.post(`${baseURL}/api/inspection/inspectionsdata`,{title,data})
}

export function GetLastInspectionTimeApi(){
  return axios.get(`${baseURL}/api/inspection/lastinspectiontime`)
}

export function SaveRecipeApi(data){
  return axios.post(`${baseURL}/api/hmi/postrecipe`,data)
}

export function DeleteRecipeApi(data){
  return axios.post(`${baseURL}/api/hmi/deleterecipe`,data)
}

export function GetPartsListApi(){
  return axios.get(`${baseURL}/api/hmi/getpartslist`)
}

export function UpdateRecipeApi(data){
  return axios.post(`${baseURL}/api/hmi/editrecipe`,data)
}

export function SaveFaultLoggerApi(data){
  return axios.post(`${baseURL}/api/hmi/save-faultlogger`,data)
}