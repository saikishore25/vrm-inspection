const asyncHandler = require("express-async-handler");
const {
  getShiftTiming,
  updateShiftTiming,
  getCameraListService,
  updateCameraListService,
  postActivityLogService,
  getActivityLogsService,
} = require("../services/configServices");

const get_shift_timing = asyncHandler(async (req, res) => {
  const records = await getShiftTiming();
  res.status(200).json(records);
});

const update_shift_timing = asyncHandler(async (req, res) => {
  const timings = req.body;

  if (
    !timings.shift1_from_time ||
    !timings.shift1_to_time ||
    !timings.shift2_from_time ||
    !timings.shift2_to_time
  ) {
    return res
      .status(400)
      .json({ message: "Missing required shift time fields" });
  }

  const s1_from = `${timings.shift1_from_time}:00`;
  const s1_to = `${timings.shift1_to_time}:00`;
  const s2_from = `${timings.shift2_from_time}:00`;
  const s2_to = `${timings.shift2_to_time}:00`;

  await updateShiftTiming(1, s1_from, s1_to);
  await updateShiftTiming(2, s2_from, s2_to);

  res.status(200).json({ message: "Success" });
});

const get_camera_name_list = asyncHandler(async (req, res) => {
  const data = await getCameraListService();
  res.json(data);
});

const update_camera_name_list = asyncHandler(async (req, res) => {
  const cameras = [
    req.body.camera_1,
    req.body.camera_2,
    req.body.camera_3,
    req.body.camera_4,
    req.body.camera_5,
    req.body.camera_6,
    req.body.camera_7,
    req.body.camera_8,
    req.body.camera_9,
  ];

  await updateCameraListService(cameras);
  res.json({ status: "Success", message: "Camera names updated successfully" });
});

const postActivityLog = asyncHandler(async (req, res) => {
  const { user, activity_type, description, action } = req.body;

  await postActivityLogService(user, activity_type, description, action);
  res.json({ status: "Success", message: "Activity logged successfully" });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const data = await getActivityLogsService();
  res.json(data);
});

module.exports = {
  get_shift_timing,
  update_shift_timing,
  get_camera_name_list,
  update_camera_name_list,
  postActivityLog,
  getActivityLogs,
};
