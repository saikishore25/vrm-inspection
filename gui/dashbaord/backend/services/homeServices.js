const {pool} = require("../configs/dbConfig");

const getRecentInspections = async (startTime,endTime, shift) => {


    let query = `
        SELECT * FROM detections
        WHERE datetime >= ? AND datetime <= ?
    `;

    const params = [startTime, endTime];

    if(shift !== "0"){
        query += ` AND shift = ? `;
        params.push(shift);
    }

    query += ` ORDER BY created_on DESC LIMIT 5`;

    const [rows] = await pool.query(query, params);
    return rows;
};


const getDailySummary = async (startTime, endTime, shift) => {
    let query = `
        SELECT
        SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok,
        SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng,
        SUM(CASE WHEN result = 2 THEN 1 ELSE 0 END) AS fok
        FROM detections
        WHERE datetime >= ? AND datetime <= ?
    `;


    const params = [startTime, endTime];
    console.log("Params", params)
    if (shift !== "0") {
        query += ` AND shift = ? `;
        params.push(shift);
    }

    const [rows] = await pool.query(query, params);
    return rows;
};


const getLastInspectionTime = async (startTime, endTime, shift) => {
    let query = `
        SELECT datetime FROM detections
        WHERE datetime >= ? AND datetime <= ?
    `;

    const params = [startTime, endTime];

    if (shift !== "0") {
        query += ` AND shift = ? `;
        params.push(shift);
    }

    query += ` ORDER BY datetime DESC LIMIT 1`;

    const [rows] = await pool.query(query, params);
    return rows;
};

module.exports = {
  getRecentInspections,
  getDailySummary,
  getLastInspectionTime
};