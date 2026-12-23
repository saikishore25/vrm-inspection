require('dotenv').config();

const mysql = require('mysql2');

// Create a connection pool
const pool = mysql.createPool({
  host: process.env.DATABASE_HOST,
  port: parseInt(process.env.DATABASE_PORT, 10),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  multipleStatements: true,
  connectionLimit: 10, 
});

// Get a connection from the pool
const getConnection = async() => {
  return new Promise((resolve, reject) => {
    pool.getConnection((err, connection) => {
      if (err) {
        console.error('Error connecting to the database:', err);
        return reject(err);
      }
      console.log('SQL Database Connected.....')
      return resolve(connection);
    });
  });
};

// Temporary heartbeat to keep connections alive
// setInterval(async () => {
//   const connection = await getConnection();
//   connection.query('SELECT 1', (err) => {
//     if (err) {
//       console.error('Error during heartbeat:', err);
//     }
//     connection.release(); // Release the connection back to the pool
//   });
// }, 60000);
setInterval(() => {
  pool.query("SELECT 1");
}, 60000);

module.exports = { pool, getConnection };