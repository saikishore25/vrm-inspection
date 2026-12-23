const asyncHandler = require("express-async-handler");
const {
  getShiftTimings,
  getPieChart,
  getBarChart,
  getModelDefectChart,
  getModelOKChart,
  getDefectPieChart
} = require("../services/analyticsServices");

const analytics_data = asyncHandler(async (req, res) => {
    const { startdate, enddate, shift } = req.params;

    const timings = await getShiftTimings();
    const shiftA = timings[0];
    const shiftB = timings[1];

    const nd = new Date(enddate);
    nd.setDate(nd.getDate() + 1);
    const nextDayStr = nd.toISOString().split("T")[0];

    let where = "";

    if (shift === "1") {
        where = `
        datetime >= '${startdate} ${shiftA.from_time}' AND
        datetime <= '${enddate} ${shiftA.to_time}' AND shift = 1
        `;
    } else if (shift === "2") {
        where = `
        datetime >= '${startdate} ${shiftB.from_time}' AND
        datetime <= '${nextDayStr} ${shiftB.to_time}' AND shift = 2
        `;
    } else {
        where = `
        datetime >= '${startdate} ${shiftA.from_time}' AND
        datetime <= '${nextDayStr} ${shiftB.to_time}'
        `;
    }

    // console.log("Where", where)

    const pie = await getPieChart(where);
    const bar = await getBarChart(startdate, enddate, where);
    const modelDefects = await getModelDefectChart(where);
    const modelOK = await getModelOKChart(where);
    const defectPie = await getDefectPieChart(where);

    res.json([pie, bar, modelDefects, modelOK, defectPie]);
});

module.exports = {
  analytics_data,
};