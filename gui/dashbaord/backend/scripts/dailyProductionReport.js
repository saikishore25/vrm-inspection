// scripts/dailyProductionReport.js

const cron = require("node-cron");
const moment = require("moment");

const { getUserReports } = require("../services/reportsServices");
const generatePDF = require("../utils/generatePDF");
const { sendMail } = require("../configs/nodemailerConfig");

const { generateReportTableHTML } = require("../controllers/reportsController");
const { getStartAndTimings } = require("../utils/dynamicShiftTimings");

const sendDailyProductionReport = () => {

    cron.schedule("28 16 * * *", async () => {

        try {
            console.log("Running daily report job...");

            const today = moment().format("YYYY-MM-DD");
            const yesterday = moment().subtract(1, "day").format("YYYY-MM-DD");
            const shift = "0";
            
            const data = await getUserReports(yesterday, yesterday, shift);

            if (!data || data.length === 0) {
                console.log("No data for report");
                return;
            }
            const pdfBuffer = await generatePDF(data, yesterday, yesterday, shift);

            const htmlTable = generateReportTableHTML(data);

            await sendMail(pdfBuffer, htmlTable);

            console.log("Report sent successfully");

        } 
        catch (err) {
            console.error("Cron job error:", err);
        }
    });

};

module.exports = { sendDailyProductionReport };