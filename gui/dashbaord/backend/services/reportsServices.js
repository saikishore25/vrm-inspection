const { pool } = require("../configs/dbConfig");

const getShiftTimings = async () => {
    const query = `SELECT * FROM shift_timings`;
    const [rows] = await pool.query(query);
    return rows;
};

const getUserReports = async (from_date, to_date, shift) => {
    const shiftTimings = await getShiftTimings();

    console.log("Shift Timings from DB:", from_date, to_date, shift, shiftTimings);

    if (!shiftTimings || shiftTimings.length < 2) {
        throw new Error("Shift timings are not configured properly.");
    }

    const shiftA = shiftTimings[0];
    const shiftB = shiftTimings[1];

    if (!shiftA || !shiftB) {
        throw new Error("Shift timings are incomplete.");
    }

    const shiftAStart = shiftA.from_time;
    const shiftAEnd = shiftA.to_time;
    const shiftBStart = shiftB.from_time;
    const shiftBEnd = shiftB.to_time;

    let query;
    let params = [];

    if (shift === "1") {
        query = `
        SELECT * FROM detections
        WHERE datetime >= ?
            AND datetime <= ?
            AND shift = 1
        ORDER BY datetime DESC
        `;
        params = [
        `${from_date} ${shiftAStart}`,
        `${to_date} ${shiftAEnd}`,
        ];

        console.log("Params", params)

    } 
    else if (shift === "2") {
        const nextDay = new Date(to_date);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split("T")[0];

        query = `
        SELECT * FROM detections
        WHERE datetime >= ?
            AND datetime <= ?
            AND shift = 2
        ORDER BY datetime DESC
        `;
        params = [
        `${from_date} ${shiftBStart}`,
        `${nextDayStr} ${shiftBEnd}`,
        ];

    } 
    else if (shift === "0") {
        const nextDay = new Date(to_date);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split("T")[0];

        query = `
        SELECT * FROM detections
        WHERE datetime >= ?
            AND datetime <= ?
        ORDER BY datetime DESC
        `;
        params = [
        `${from_date} ${shiftAStart}`,
        `${nextDayStr} ${shiftBEnd}`,
        ];
        console.log("Params Shift 0", params)
    } 
    else {
        throw new Error("Invalid shift value");
    }

    const [rows] = await pool.query(query, params);
    // console.log("Executed rows", rows);
    return rows;
};

const formatTime = (dt) => new Date(dt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const formatDate = (dt) => new Date(dt).toLocaleDateString("en-GB");

const getVariantSummary = (data) => {

    if (!data || data.length === 0) return [];

    data.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    const result = [];
    let current = null;

    data.forEach(row => {

        if (!current || current.part_no !== row.variant_id) {

            if (current) result.push(current);

            current = {
                part_no: row.variant_id,
                start_time: row.datetime,
                end_time: row.datetime,
                total_parts: 0,
                ok_parts: 0,
                ng_parts: 0
            };
        }

        current.end_time = row.datetime;

        current.total_parts += 1;

        if (row.result === 1) current.ok_parts += 1;
        else if (row.result === 0) current.ng_parts += 1;

    });

    if (current) result.push(current);

    return result.map((item, index) => {

        const start = new Date(item.start_time);
        const end = new Date(item.end_time);

        const totalSeconds = (end - start) / 1000;

        const idealTime = item.total_parts > 0
            ? totalSeconds / item.total_parts
            : 0;

        return {
            sr_no: index + 1,
            date: formatDate(item.start_time),
            part_no: item.part_no,
            start_time: formatTime(item.start_time),
            end_time: formatTime(item.end_time),
            total_parts: item.total_parts,
            ok_parts: item.ok_parts,
            ng_parts: item.ng_parts,
            ideal_time: idealTime.toFixed(2),
            ideal_time_color: idealTime > 7 ? "red" : "green"
        };
    });
};


module.exports = {
    getUserReports,
    getVariantSummary,
};
