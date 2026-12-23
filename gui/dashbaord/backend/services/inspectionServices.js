const {pool} = require('../configs/dbConfig');
const classLabels = require("../../frontend/src/utils/class_labels.json");
const defectLabels = require("../../frontend/src/utils/defect_labels.json");
const getBoundingBoxesByInspectionId = async (inspectionId) => {

    const query = `
        SELECT 
            variant_id,
            inspection_id,
            bounding_boxes,
            created_on,
            updated_on
        FROM detections
        WHERE inspection_id = ?;
    `;

    try{

        const [rows] = await pool.query(query, [inspectionId]);
        return rows;
    } 
    
    catch(error){

        throw error;
    }
};


async function getLast24HrDetectionsByVariant(variantId) {
    const query = `
        SELECT
            COUNT(*) AS total_count,
            SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng_count,
            SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok_count,
            SUM(CASE WHEN result = 2 THEN 1 ELSE 0 END) AS fok_count,
            SUM(CASE WHEN result = 3 THEN 1 ELSE 0 END) AS fng_count
        FROM detections
        WHERE variant_id = ?
          AND datetime >= CURDATE()
          AND datetime < CURDATE() + INTERVAL 1 DAY
    `;

    const [rows] = await pool.query(query, [variantId]);
    return rows[0];
}


const getReviewDataByInspectionId = async (inspectionId) => {

    const query = `
        SELECT *
        FROM detections
        WHERE inspection_id = ?
    `;

    const [rows] = await pool.execute(query, [inspectionId]);
    return rows;
};


const forceOk = async (inspection_id) => {

    const query = `
        UPDATE detections
        SET result = 2  
        WHERE inspection_id = ?;
    `;

    try {
        const [rows] = await pool.execute(query, [inspection_id]);
        return rows;
    } 
    
    catch (error) {
        throw error;
    }
};

const getPositionCheckByInspectionId = async (inspectionId) => {

  const query = `
    SELECT
      inspection_id,
      position_check
    FROM detections
    WHERE inspection_id = ?
    LIMIT 1;
  `;

  try {

    const [rows] = await pool.query(query, [inspectionId]);

    return rows;

  } 
  catch (error) {

    throw error;

  }
};


const putInspectionRecord = async (data) => {

    
    const [shift_timings] = await pool.query("SELECT * FROM shift_timings");

    let shift = 2;

    const currentTime = new Date().toTimeString().slice(0, 8);

    if (currentTime >= shift_timings[0].from_time &&
        currentTime < shift_timings[0].to_time) {
        shift = 1;
    }

    const childPartKeys = classLabels.map(i => i.key);
    const defectKeys = defectLabels.map(i => i.key);
    const totalKeys = classLabels.map(i => `total_${i.key}`);

    const allColumns = [
        "inspection_id",
        "variant_id",
        "bounding_boxes",
        "position_check",
        ...childPartKeys,
        ...defectKeys,
        "total_parts",
        ...totalKeys,
        "shift",
        "result",
        "user"
    ];

    const placeholders = allColumns.map(() => "?").join(",");

    const query = `
        INSERT INTO detections (${allColumns.join(",")})
        VALUES (${placeholders})
    `;

    const values = allColumns.map(field => {
        if (field === "shift") return shift;
        if (field === "bounding_boxes") return JSON.stringify(data.bounding_boxes);
        if (field === "position_check") return data.position_checking ? JSON.stringify(data.position_checking) : null;

        return data[field] ?? null;
    });

    const [rows] = await pool.query(query, values);

    return rows;
};


const getLastInspectionTime = async () => {
    
    const query = `
    SELECT created_on
    FROM detections
        WHERE DATE(datetime) = CURDATE()
        ORDER BY datetime DESC
        LIMIT 1
        `;

    const data = await fetchData(query);
    
    if (!data?.length) {
        return "No records available";
    }
    
    const createdOn = new Date(data[0].created_on);
    
    return createdOn.toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
    });
};

module.exports = {
    getBoundingBoxesByInspectionId,
    getLast24HrDetectionsByVariant,
    getReviewDataByInspectionId,
    forceOk,
    getPositionCheckByInspectionId,
    putInspectionRecord,
    getLastInspectionTime
}