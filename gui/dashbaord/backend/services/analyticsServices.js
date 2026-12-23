const {pool} = require("../configs/dbConfig");

const {
  buildAggregatedColumns,
  buildTotalAggregatedColumns,
  buildDefectAggregatedColumns,
} = require("../utils/queryBuilder");

async function run(sql) {
    const conn = await pool.getConnection();
    try {
        const [rows] = await conn.query(sql);
        return rows;
    } finally {
        conn.release();
    }
}

exports.getShiftTimings = () => {
    return run(`SELECT * FROM shift_timings`);
};

exports.getPieChart = (where) => {
    const sql = `
        SELECT 
        SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok,
        SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng,
        SUM(CASE WHEN result = 2 THEN 1 ELSE 0 END) AS fok,
        ${buildAggregatedColumns(1)}
        FROM detections
        WHERE ${where};
    `;
    return run(sql);
};

exports.getBarChart = (from, to, where) => {
    const sql = `
        WITH RECURSIVE date_series AS (
            SELECT DATE('${from}') AS date
            UNION ALL
            SELECT date + INTERVAL 1 DAY 
            FROM date_series
            WHERE date < DATE('${to}')
        )
        SELECT 
            ds.date AS date,
            SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok,
            SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng,
            SUM(CASE WHEN result = 2 THEN 1 ELSE 0 END) AS fok
        FROM date_series ds
        LEFT JOIN detections d 
            ON DATE(d.datetime) = ds.date AND (${where})
        GROUP BY ds.date
        ORDER BY ds.date ASC;
    `;
    return run(sql);
};

exports.getModelDefectChart = (where) => {
    const sql = `
        SELECT 
        variant_id,
        ${buildAggregatedColumns(1)},      -- dynamic class sums
        ${buildTotalAggregatedColumns(1)}, -- dynamic total_class sums
        COUNT(*) AS ng
        FROM detections
        WHERE result = 0 AND ${where}
        GROUP BY variant_id
        ORDER BY ng DESC;
    `;
    return run(sql);
};

exports.getModelOKChart = (where) => {
    const sql = `
        SELECT 
        variant_id,
        COUNT(*) AS ok
        FROM detections
        WHERE result = 1 AND ${where}
        GROUP BY variant_id
        ORDER BY ok DESC;
    `;
    return run(sql);
};

exports.getDefectPieChart = (where) => {
    const sql = `
        SELECT 
        SUM(CASE WHEN result = 1 THEN 1 ELSE 0 END) AS ok,
        SUM(CASE WHEN result = 0 THEN 1 ELSE 0 END) AS ng,
        sum(CASE WHEN result = 2 THEN 1 ELSE 0 END) AS fok,
        ${buildDefectAggregatedColumns()}
        FROM detections
        WHERE ${where};
    `;
    return run(sql);
};
