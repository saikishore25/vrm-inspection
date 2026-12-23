const asyncHandler = require("express-async-handler");
const { getUserReports } = require("../services/reportsServices");
const { getVariantSummary } = require("../services/reportsServices");

const getReportsData = asyncHandler(async (req, res) => {
    const { from_date, to_date, shift } = req.params;
    console.log("Received Report Params:", from_date, to_date, shift);

    try {
        const data = await getUserReports(from_date, to_date, shift);
        // console.log("Fetched Reports Data:", data);
        res.json(data);
    } 
    
    catch (error) {

        console.log("Error fetching Reports data:", error);
        res.status(500).json({
        message: "Error fetching data",
        error: error.message,
        });
    }
});


const generateReportTableHTML = (data) => {
    const summary = getVariantSummary(data);

    let rows = summary.map((row) => `
        <tr>
            <td>${row.date}</td>
            <td>${row.sr_no}</td>
            <td>${row.part_no}</td>
            <td>${row.start_time}</td>
            <td>${row.end_time}</td>
            <td>${row.total_parts}</td>
            <td style="color:green">${row.ok_parts}</td>
            <td style="color:red">${row.ng_parts}</td>

            <td style="
                color: ${row.ideal_time_color === 'red' ? '#c0392b' : '#27ae60'};
                font-weight: bold;
                background: ${row.ideal_time_color === 'red' ? '#fdecea' : '#eafaf1'};
            ">
                ${row.ideal_time > 0 ? `${row.ideal_time}s` : '-'}
            </td>
        </tr>
    `).join("");

    return `
        <h3>Daily Production Summary</h3>

        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width:100%; text-align:center;">
            <thead>
                <tr style="background:#2c3e50; color:white;">
                    <th>Date</th>
                    <th>Sr No</th>
                    <th>Part No</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Total Parts</th>
                    <th>OK Parts</th>
                    <th>Not OK Parts</th>
                    <th>Ideal Time (sec)<7secs</th> 
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
    `;
};

module.exports = {
    getReportsData,
    generateReportTableHTML
};
