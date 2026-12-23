const { pool } = require("../configs/dbConfig");
const { getStartAndTimings } = require("../utils/dynamicShiftTimings");

async function searchDetections(filters) {
    const {
        inspection_id,
        part_id,
        shift,
        status,
        startDate,
        endDate
    } = filters;

    let query = `SELECT * FROM detections `;
    let conditions = [];

    if (inspection_id) {
        conditions.push(`inspection_id = '${inspection_id}'`);
    }

    if (part_id) {
        conditions.push(`variant_id = '${part_id}'`);
    }

    const shiftMap = {
        "Shift A": 1,
        "Shift B": 2,
        "Shift C": 3
    };

    let shiftValue = 0;

    if (shift && shift !== "All Shifts") {
        shiftValue = shiftMap[shift];
        conditions.push(`shift = ${shiftValue}`);
    }

    if (status && status !== "Both") {
        conditions.push(status === "OK" ? `result = 1` : `result = 0`);
    }

    // SHIFT-AWARE DATE FILTER
    if (startDate && endDate) {
        const { startTime, endTime } = await getStartAndTimings(
            startDate,
            endDate,
            shiftValue
        );

        // console.log("Computed Time Range:", startTime, endTime);

        conditions.push(`datetime >= '${startTime}' AND datetime <= '${endTime}'`);
    }

    if (conditions.length > 0) {
        query += "WHERE " + conditions.join(" AND ");
    }

    query += ";";

    // console.log("Final SQL Query:", query);

    const [rows] = await pool.query(query);

    return rows;
}

module.exports = {
    searchDetections,
};
