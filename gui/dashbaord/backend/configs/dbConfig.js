const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  
    host: process.env.DATABASE_HOST,
    port: parseInt(process.env.DATABASE_PORT, 10), 
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    multipleStatements: true,
    queueLimit: 0,
    waitForConnections: true,
    connectionLimit: 10,

});


async function keepAlive(){

    let connection;
    try{

        connection = await pool.getConnection();
        await connection.ping();
        console.log('Connected to the MySQL server (via connection pool).');
    } 
    catch(error){
        
        console.log('Error in DB keepAlive: ' + error.message);
    }
    
    finally{
        
        if(connection){

            connection.release();

        }

    }

}


setInterval(keepAlive, 60000);


module.exports = {pool};
