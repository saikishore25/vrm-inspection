const asyncHandler= require('express-async-handler')
const {getConnection} = require('../Config/db');
const fs = require('fs');
const path = require('path');

// ===============================================
// REUSABEL FUNCTIONS
// ===============================================

const global_features=async()=>{

    const connection = await getConnection();
        
        try {
          
            let query = `SELECT detection_type_id, is_enabled FROM global_features WHERE detection_type_id IN (1, 3, 4)`;
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
}

const update_global_features = async(vehicle,mobile,theft) => {

    const connection = await getConnection();
        
        try {
          
            let query = `UPDATE global_features SET is_enabled=${vehicle} WHERE detection_type_id='1';
                   UPDATE global_features SET is_enabled=${vehicle} WHERE detection_type_id='2';
                   UPDATE global_features SET is_enabled=${mobile} WHERE detection_type_id='3';
                   UPDATE global_features SET is_enabled=${theft} WHERE detection_type_id='4';`;
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
};

const get_camera_list_query=async()=>{

    const connection = await getConnection();
        
        try {
          
            let query = `SELECT camera_num from camera_settings;`
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
}

const get_camera_feature_detections=async(camera_id)=>{

    const connection = await getConnection();
        
        try {
          
            let query=`SELECT * from camera_features WHERE camera_num=${camera_id} ORDER BY detection_type_id ASC;`
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
}

const update_camera_features=async(camera_id,vehicle,mobile,theft)=>{

    const connection = await getConnection();
        
        try {
          
            let query=`UPDATE camera_features SET is_enabled=${vehicle} WHERE detection_type_id='1' AND camera_num=${camera_id};
                   UPDATE camera_features SET is_enabled=${vehicle} WHERE detection_type_id='2' AND camera_num=${camera_id};
                   UPDATE camera_features SET is_enabled=${mobile} WHERE detection_type_id='3' AND camera_num=${camera_id};
                   UPDATE camera_features SET is_enabled=${theft} WHERE detection_type_id='4' AND camera_num=${camera_id};`
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
}

const db_onAllCameraFeatures=async()=>{

    const connection = await getConnection();
        
        try {
          
            let query=`UPDATE camera_features set is_enabled=1;`
          
          return new Promise((resolve, reject) => {
            connection.query(query, (error, results, fields) => {
              if (error) {
                reject(error);
              } else {
                resolve('UPDATED');
              }
            });
          });
        } catch (error) {
          console.error('Error executing query:', error);
        } finally {
          connection.release(); // Release the connection back to the pool
        }
}

// ===============================================
// API CALLS
// ===============================================

const get_global_features=asyncHandler(async(req,res)=>{

    const get_result= await global_features();
    const get_camera_list= await get_camera_list_query();

    res.json([get_result, get_camera_list])
})

const post_global_features=asyncHandler(async(req,res)=>{

    const {update_vehicle_detection,update_mobile_detection,update_theft_detection}= req.body
    // res.json({update_vehicle_detection,update_mobile_detection,update_theft_detection})
    const updated_result=await update_global_features(update_vehicle_detection,update_mobile_detection,update_theft_detection);

    res.json(updated_result)
})

const get_camera_features=asyncHandler(async(req,res)=>{
    const { camera_id } = req.query; // Assuming the parameter is in the query string
  const parsedCameraId = parseInt(camera_id, 10);
    const result_get_camera= await get_camera_feature_detections(parsedCameraId);

    res.json(result_get_camera);
})

const post_camera_features=asyncHandler(async(req,res)=>{
    const {camera_id,update_vehicle_detection,update_mobile_detection,update_theft_detection}= req.body;

    const updated_result= await update_camera_features(camera_id,update_vehicle_detection,update_mobile_detection,update_theft_detection);

    res.json(updated_result);
})

const post_on_all_camera_features=asyncHandler(async(req,res)=>{
    const on_allCameraFeatures= await db_onAllCameraFeatures();

    res.json(on_allCameraFeatures);
})

module.exports={
    get_global_features,
    post_global_features,
    post_camera_features,
    get_camera_features,
    post_on_all_camera_features
}