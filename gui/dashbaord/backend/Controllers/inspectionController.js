const asyncHandler = require("express-async-handler");
const { getConnection } = require("../Config/db");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
require("dotenv").config();
const classLabels = require("../../frontend/src/utils/class_labels.json");
const defectLabels = require("../../frontend/src/utils/defect_labels.json");
const { getBoundingBoxesByInspectionId, getLast24HrDetectionsByVariant, getReviewDataByInspectionId, forceOk, getPositionCheckByInspectionId, putInspectionRecord} = require("../services/inspectionServices");


// =========================================================
// REUSABLE FUNCTIONS
// =========================================================

const fetchData = async (query) => {
  const connection = await getConnection();

  try {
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
    console.error("Error executing query:", error);
  } finally {
    connection.release(); // Release the connection back to the pool
  }
};

// ======================================
// API FUNCTION
// ======================================
const getDailyShiftRecordsData = asyncHandler(async (req, res) => {

    const connection = await getConnection();

    try {
        const shiftTimingQuery = `SELECT * FROM shift_timings;`;
        const shiftTimingsData = await connection.promise().query(shiftTimingQuery);
        if (!shiftTimingsData[0] || shiftTimingsData[0].length < 2) {
        return res
            .status(500)
            .json({ message: "Shift timings are not properly configured." });
        }
        const shiftA = shiftTimingsData[0].find((shift) => shift.id === 1);
        const shiftB = shiftTimingsData[0].find((shift) => shift.id === 2);
        if (!shiftA || !shiftB) {
        return res
            .status(500)
            .json({ message: "Shift A or B timings are missing." });
        }
        const shiftAStart = shiftA.from_time;
        const shiftAEnd = shiftA.to_time;
        const shiftBStart = shiftB.from_time;
        const shiftBEnd = shiftB.to_time;

        const currentDate = new Date(); // Current date and time
        const offsetMilliseconds = (5 * 60 + 30) * 60 * 1000; // 5 hours and 30 minutes in milliseconds
        const updatedDate = new Date(currentDate.getTime() + offsetMilliseconds); // Add the offset

        const requestedDate = updatedDate.toISOString().split("T")[0];

        // const requestedDate = new Date().toISOString().split('T')[0];
        // const requestedDate = '2024-12-05';

        const [year, month, day] = requestedDate.split("-").map(Number);

        if (!year || !month || !day) {
        return res
            .status(400)
            .json({ message: "Invalid date format. Expected 'YYYY-MM-DD'." });
        }

        let shift, startTime, endTime;
        const currentTimeStr = new Date().toTimeString().split(" ")[0];
        // const currentTimeStr = '03:00:00';

        // res.json([requestedDate, currentTimeStr])
        if (currentTimeStr >= shiftAStart && currentTimeStr < shiftAEnd) {
        shift = 1;
        startTime = `${requestedDate} ${shiftAStart}`;
        endTime = `${requestedDate} ${shiftAEnd}`;
        } else if (currentTimeStr >= shiftBStart || currentTimeStr < shiftBEnd) {
        shift = 2;

        if (currentTimeStr >= shiftBStart) {
            startTime = `${requestedDate} ${shiftBStart}`;
            const nextDay = new Date(year, month - 1, day + 1); // Construct next day
            endTime = `${nextDay.getFullYear()}-${String(
            nextDay.getMonth() + 1
            ).padStart(2, "0")}-${String(nextDay.getDate()).padStart(
            2,
            "0"
            )} ${shiftBEnd}`;
        } else {
            const previousDay = new Date(year, month - 1, day - 1); // Construct previous day
            startTime = `${previousDay.getFullYear()}-${String(
            previousDay.getMonth() + 1
            ).padStart(2, "0")}-${String(previousDay.getDate()).padStart(
            2,
            "0"
            )} ${shiftBStart}`;
            endTime = `${requestedDate} ${shiftBEnd}`;
        }
        }
        const query = `
        SELECT
            SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok,
            SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng
        FROM detections
        WHERE created_on >= '${startTime}'
            AND created_on < '${endTime}'
            AND shift = ${shift};
        `;
        // res.json(query)
        const data = await connection.promise().query(query);

        res.json([{ ok: data[0][0].ok || 0, ng: data[0][0].ng || 0 }]);
    } 
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Something went wrong", error: err.message });
    } 
    finally {
        connection.release();
    }
});

const getDailyRecordsData = asyncHandler(async (req, res) => {
    const connection = await getConnection();

    try {
        const query = `SELECT SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok, SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng from detections where DATE(created_on)=CURDATE() group by DATE(created_on);`;

        const data = await connection.promise().query(query);
        res.json(data[0]);
    } 
    catch (err) {
        console.log(err);
        res.json("Something went wrong");
    } 
    finally {
        connection.release();
    }
});

const uploadImages = asyncHandler(async (req, res) => {
  try {
    const { inspection_id, images, date } = req.body;
    const {
      camera_1,
      camera_2,
      camera_3,
      camera_4,
      camera_5,
      camera_6,
      camera_7,
      camera_8,
      camera_9,
    } = images;

    const baseDir = process.env.IMAGE_INSPECTION_DIR || "../../inspected_img";

    const saveCompressedImage = async (base64, camera) => {
      const dir = path.join(baseDir, date, camera);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const formatMatch = base64.match(/^data:image\/(\w+);base64,/);
      if (!formatMatch) throw new Error("Unsupported image format");

      const base64Data = base64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      console.log(
        `[${camera}] Original size: ${(buffer.length / 1024).toFixed(2)} KB`
      );

      let quality = 90;
      let compressedBuffer;

      while (quality >= 30) {
        const sharpInstance = sharp(buffer);
        compressedBuffer = await sharpInstance.jpeg({ quality }).toBuffer();

        if (compressedBuffer.length < 1024 * 1024) break;
        quality -= 10;
      }

      if (compressedBuffer.length >= 1024 * 1024) {
        console.warn(`[${camera}] Image is still over 1MB after compression`);
      }

      console.log(
        `[${camera}] Compressed size: ${(
          compressedBuffer.length / 1024
        ).toFixed(2)} KB`
      );

      const ext = "jpg";
      const filePath = path.join(dir, `${inspection_id}.${ext}`);
      fs.writeFileSync(filePath, compressedBuffer);
    };

    const promises = [];

    if (camera_1) promises.push(saveCompressedImage(camera_1, "cam1"));
    if (camera_2) promises.push(saveCompressedImage(camera_2, "cam2"));
    if (camera_3) promises.push(saveCompressedImage(camera_3, "cam3"));
    if (camera_4) promises.push(saveCompressedImage(camera_4, "cam4"));
    if (camera_5) promises.push(saveCompressedImage(camera_5, "cam5"));
    if (camera_6) promises.push(saveCompressedImage(camera_6, "cam6"));
    if (camera_7) promises.push(saveCompressedImage(camera_7, "cam7"));
    if (camera_8) promises.push(saveCompressedImage(camera_8, "cam8"));
    if (camera_9) promises.push(saveCompressedImage(camera_9, "cam9"));

    await Promise.all(promises);

    res
      .status(200)
      .json({ message: "Images saved and compressed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error saving images" });
  }
});

const insertDetectionRecordsData = asyncHandler(async (req, res) => {

    try {

        await putInspectionRecord(req.body);

        return res.status(200).json({message: "Inserted Data Successfully"});
    } 
    
    catch (err) {

        console.error("Insert Detection Error:", err);

        return res.status(500).json({
            message: err.message || "Something went wrong"
        });
    }
});


const getLastInspectionTime = asyncHandler(async (req, res) => {

    try {

        const data = await getLastInspectionTime();
        res.json(data);

    } 
    
    catch (err) {

        console.log(err);
        res.json("Something went wrong");
    }
});


const getBoundingBoxesByInspectionID = async (req, res) => {
    try {
        const { inspection_id } = req.params;

        if (!inspection_id) {
        return res.status(400).json({ message: "inspection_id is required" });
        }

        const detections = await getBoundingBoxesByInspectionId(inspection_id);

        return res.status(200).json({
            success: true,
            count: detections.length,
            data: detections
        });

    } catch (err) {
        console.error("Error fetching detections:", err);
        return res.status(500).json({
        success: false,
        message: "Internal Server Error"
        });
    }
}


const getLast24HrInspectionByVariant = async (req, res)=>{

    try {
        const { variant_id } = req.query;
        console.log("Variant id", variant_id)
        

        if (!variant_id) {
            return res.status(400).json({
                success: false,
                message: "variant_id is required",
            });
        }

        const data = await getLast24HrDetectionsByVariant(variant_id);
        console.log("The variant data", data)

        res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    } 
    catch (error) {
        console.error("Error fetching detections:", error);
        res.status(500).json({
        success: false,
        message: "Internal server error",
        });
    }
}

const getInspectionDetailsByID = asyncHandler(async (req, res) => {

    const req_id = req.params.id;

    const data = await getReviewDataByInspectionId(req_id);

    res.json(data);
});

const forceInspectionOk = async (req, res) => {
    const { inspection_id } = req.body;

    if (!inspection_id) {
      return res.status(400).json({ message: "inspection_id required" });
    }

    await forceOk(inspection_id);

    res.json({
      message: "Inspection forced OK",
      inspection_id,
      result: 2
    });
};

const getPositionCheck = asyncHandler(async (req, res) => {

    const { id } = req.params;

    if (!id) {
        return res.status(400).json({
        success: false,
        message: "Inspection ID is required",
        });
    }

    const rows = await getPositionCheckByInspectionId(id);

    if (!rows.length) {
        return res.status(404).json({
        success: false,
        message: "Inspection not found",
        });
    }

    let positionCheck = rows[0].position_check;

    // Parse JSON if stored as string
    if (typeof positionCheck === "string") {
        positionCheck = JSON.parse(positionCheck);
    }

    return res.status(200).json({
        success: true,
        data: positionCheck,
    });
});

module.exports = {
    getDailyRecordsData,
    getDailyShiftRecordsData,
    insertDetectionRecordsData,
    getLastInspectionTime,
    fetchData,
    uploadImages, 
    getBoundingBoxesByInspectionID,
    getLast24HrInspectionByVariant,
    getInspectionDetailsByID,
    forceInspectionOk,
    getPositionCheck
};
