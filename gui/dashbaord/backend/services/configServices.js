const { pool } = require("../configs/dbConfig");

const getShiftTiming = async () => {
  try {
    const sql = `
      SELECT 
        id, 
        TIME_FORMAT(from_time, '%H:%i') AS from_time, 
        TIME_FORMAT(to_time, '%H:%i') AS to_time, 
        created_at, 
        updated_at 
      FROM shift_timings;
    `;
    const [rows] = await pool.query(sql);
    return rows;
  } catch (err) {
    console.error("Shift timing fetch error:", err);
    throw err;
  }
};

const updateShiftTiming = async (shiftId, start_time, end_time) => {
  try {
    const sql = `
      UPDATE shift_timings
      SET from_time = ?, to_time = ?
      WHERE id = ?;
    `;
    const [result] = await pool.query(sql, [
      start_time,
      end_time,
      shiftId,
    ]);
    return result;
  } catch (err) {
    console.error("Shift timing update error:", err);
    throw err;
  }
};

const getCameraListService = async () => {
  try {
    const sql = `SELECT * FROM camera_list ORDER BY camera_id;`;
    const [rows] = await pool.query(sql);
    return rows;
  } catch (err) {
    console.error("Camera list fetch error:", err);
    throw err;
  }
};

const updateCameraListService = async (cameras) => {
  try {
    for (let i = 0; i < cameras.length; i++) {
      const cameraId = i + 1;
      const cameraName = cameras[i];

      const checkSql = `
        SELECT camera_id FROM camera_list WHERE camera_id = ?;
      `;
      const [existing] = await pool.query(checkSql, [cameraId]);

      if (existing.length > 0) {
        const updateSql = `
          UPDATE camera_list SET camera_name = ?
          WHERE camera_id = ?;
        `;
        await pool.query(updateSql, [cameraName, cameraId]);
      } else {
        const insertSql = `
          INSERT INTO camera_list (camera_id, camera_name)
          VALUES (?, ?);
        `;
        await pool.query(insertSql, [cameraId, cameraName]);
      }
    }
  } catch (err) {
    console.error("Camera list update error:", err);
    throw err;
  }
};

const postActivityLogService = async (
  user,
  activity_type,
  description,
  action
) => {
  try {
    const sql = `
      INSERT INTO activity_logs
        (datetime, activity_type, description, action, user)
      VALUES (NOW(), ?, ?, ?, ?);
    `;
    const [result] = await pool.query(sql, [
      activity_type,
      description,
      action,
      user,
    ]);
    return result;
  } catch (error) {
    console.error("Activity log insertion error:", error);
    throw error;
  }
};

const getActivityLogsService = async () => {
  try {
    const sql = `
      SELECT 
        log_id,
        DATE_FORMAT(datetime, '%Y-%m-%d %H:%i:%s') AS datetime,
        activity_type,
        description,
        action,
        user
      FROM activity_logs
      ORDER BY datetime DESC;
    `;
    const [rows] = await pool.query(sql);
    return rows;
  } catch (err) {
    console.error("Activity logs fetch error:", err);
    throw err;
  }
};

module.exports = {
  getShiftTiming,
  updateShiftTiming,
  getCameraListService,
  updateCameraListService,
  postActivityLogService,
  getActivityLogsService,
};
