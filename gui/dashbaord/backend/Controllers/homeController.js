const asyncHandler= require('express-async-handler')
const {getConnection}= require('../Config/db');
const { getRecentInspections, getDailySummary, getLastInspectionTime}  = require("../services/homeServices");
const { getStartAndTimings } = require('../utils/dynamicShiftTimings');


const fetchData = async (query, params = []) => {
    const connection = await getConnection();
    try {
        const [rows] = await connection.promise().query(query, params);
        // console.log(new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), "after executing query:");
        return rows;
    } finally {
        connection.release();
    }
};




const getDashboardData = asyncHandler(async (req, res) => {
    const { date, shift } = req.params;
    // console.log("shift", shift)
    const {startTime, endTime} = await getStartAndTimings(date, date, shift);
    // console.log("Exact date times for Dashboard Data", startTime, endTime);
    const summary = await getDailySummary(startTime, endTime, shift);
    const recent = await getRecentInspections(startTime, endTime, shift);
    const lastInspection = await getLastInspectionTime(startTime, endTime, shift);

    res.json([summary, recent, lastInspection]);
});


const lip= async() =>{
    const query = `select datetime from detections order by datetime DESC limit 1;`
        return await fetchData(query);
}

module.exports= {
    getDashboardData,
    fetchData,
    lip
}
