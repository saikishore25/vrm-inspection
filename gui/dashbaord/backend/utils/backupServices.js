const fs = require('fs');
const path = require('path');
const winston = require('winston');
const archiver = require('archiver');
const { exec } = require('child_process');
const cron = require('node-cron');

const { pool } = require('../configs/dbConfig');

const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'backup.log' })
    ]
});
const ROOT_DIR = path.resolve(__dirname, "..");

const BACKUP_DIR = path.join(ROOT_DIR, process.env.BACKUP_FOLDER || "backup_folder");

if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR);
}

const isToday = (date) => {
    const today = new Date().toISOString().slice(0, 10);
    const givenDate = new Date(date).toISOString().slice(0, 10);
    return today === givenDate;
};

async function getLastInspectionDate() {
    const [rows] = await pool.query(`
    SELECT datetime 
    FROM detections 
    ORDER BY datetime DESC 
    LIMIT 1
  `);
    return rows?.[0]?.datetime || null;
}

async function backupDatabaseForDate(date) {
    const DB_NAME = process.env.DATABASE_DATABASE;
    const DB_USER = process.env.DATABASE_USER;
    const DB_PASSWORD = process.env.DATABASE_PASSWORD;
    const MYSQLDUMP_PATH = process.env.MYSQLDUMP_PATH;

    const BACKUP_FILE = path.join(BACKUP_DIR, `backup-${date}.sql`);

    const cmd = `"${MYSQLDUMP_PATH}" -u ${DB_USER} -p${DB_PASSWORD} --no-tablespaces --no-data ${DB_NAME} -r ${BACKUP_FILE}`;

    return new Promise((resolve, reject) => {
        exec(cmd, (err, stdout, stderr) => {
            if (err) {
                logger.error(`Structure dump failed: ${stderr || err.message}`);
                return reject(err);
            }
            logger.info(`Structure backup completed for ${date}`);
            resolve();
        });
    });
}

async function backupTableDataForDate(date, tables) {
    const DB_NAME = process.env.DATABASE_DATABASE;
    const DB_USER = process.env.DATABASE_USER;
    const DB_PASSWORD = process.env.DATABASE_PASSWORD;
    const MYSQLDUMP_PATH = process.env.MYSQLDUMP_PATH;

    for (const table of tables) {
        const BACKUP_FILE = path.join(BACKUP_DIR, `backup-${date}.sql`);

        const cmd = `"${MYSQLDUMP_PATH}" -u ${DB_USER} -p${DB_PASSWORD} --no-tablespaces ${DB_NAME} ${table} --where="DATE(created_on) = '${date}'" >> ${BACKUP_FILE}`;

        await new Promise((resolve, reject) => {
            exec(cmd, (err, stdout, stderr) => {
                if (err) {
                    logger.error(`Table backup failed (${table}): ${stderr || err.message}`);
                    reject(err);
                } else {
                    logger.info(`Table ${table} backup done`);
                    resolve();
                }
            });
        });
    }
}

async function backupDatabase() {
    try {
        const lastDateRaw = await getLastInspectionDate();

        if (!lastDateRaw) {
            logger.info('No inspections found — skipping DB backup');
            return;
        }

        const lastDate = new Date(lastDateRaw).toISOString().slice(0, 10);

        if (isToday(lastDate)) {
            logger.info(`Backup skipped — today (${lastDate})`);
            return;
        }

        const backupFile = path.join(BACKUP_DIR, `backup-${lastDate}.sql`);

        if (fs.existsSync(backupFile)) {
            logger.info(`Backup already exists — skipping`);
            return;
        }

        const tables = [
            'detections',
            'shift_timings',
            'user_credentials',
            'camera_1', 'camera_2', 'camera_3', 'camera_4', 'camera_5',
            'camera_6', 'camera_7', 'camera_8', 'camera_9',
            'camera_list',
            'recipe'
        ];

        await backupDatabaseForDate(lastDate);
        await backupTableDataForDate(lastDate, tables);

        logger.info(`Database backup completed for ${lastDate}`);
    }
    catch (err) {
        logger.error(`DB Backup failed: ${err.message}`);
    }
}

async function backupImages() {
    try {
        const lastDateRaw = await getLastInspectionDate();

        if (!lastDateRaw) return;

        const lastDate = new Date(lastDateRaw).toISOString().slice(0, 10).replace(/-/g, '');

        if (isToday(lastDateRaw)) return;

        const zipPath = path.join(BACKUP_DIR, `backup-${lastDate}.zip`);

        if (fs.existsSync(zipPath)) return;

        const sourceDir = path.resolve(process.env.IMAGE_INSPECTION_DIR);

        if (!fs.existsSync(sourceDir)) return;

        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        archive.pipe(output);

        const files = fs.readdirSync(sourceDir).filter(file =>
            file.startsWith(lastDate)
        );

        if (!files.length) return;

        files.forEach(file => {
            archive.file(path.join(sourceDir, file), { name: file });
        });

        await archive.finalize();

        logger.info(`Image backup completed for ${lastDate}`);
    }
    catch (err) {
        logger.error(`Image backup failed: ${err.message}`);
    }
}

function scheduleBackup() {
    cron.schedule('0 0 * * *', () => {
        logger.info('Running scheduled backup...');
        backupDatabase();
        backupImages();
    });
}

module.exports = {
    backupDatabase,
    backupImages,
    scheduleBackup
};
