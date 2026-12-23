const { pool } = require("../configs/dbConfig");


const findemail = async (email) => {
    const query = `
        SELECT *
        FROM user_credentials
        WHERE email = ?
        LIMIT 1
    `;
    const [rows] = await pool.query(query, [email]);
    return rows;
};


const savedata_user = async (firstname, lastname, access, email, password) => {
    const query = `
        INSERT INTO user_credentials
        (firstname, lastname, access, email, password)
        VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
        firstname,
        lastname,
        access,
        email,
        password,
    ]);
    return result;
};


const get_user_details = async (email) => {
    const query = `
        SELECT *
        FROM user_credentials
        WHERE email = ?
        LIMIT 1
    `;
    const [rows] = await pool.query(query, [email]);
    return rows;
};


const resetPassword = async (email, password) => {
    const query = `
        UPDATE user_credentials
        SET password = ?
        WHERE email = ?
    `;
    const [result] = await pool.query(query, [password, email]);
    return result;
};


const getAllUsers = async () => {
    const query = `SELECT * FROM user_credentials`;
    const [rows] = await pool.query(query);
    return rows;
};


const deleteUserByEmail = async (email) => {
    const query = `DELETE FROM user_credentials WHERE email = ?`;
    const [result] = await pool.query(query, [email]);
    return result;
};

module.exports = {
    findemail,
    savedata_user,
    get_user_details,
    resetPassword,
    getAllUsers,
    deleteUserByEmail,
};
