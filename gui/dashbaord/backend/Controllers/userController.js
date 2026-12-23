const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const {findemail, savedata_user, get_user_details, resetPassword, getAllUsers, deleteUserByEmail,} = require("../services/userServices");

const registerUser = asyncHandler(async (req, res) => {
    const { firstname, lastname, access, email, password, conformpassword } = req.body;

    if (!firstname || !lastname || !access || !email || !password || !conformpassword) {
        return res.status(400).json("Please add all fields" );
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json("Invalid email format" );
    }
    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=])[A-Za-z\d@$!%*?&#^()_\-+=]{8,}$/;

    if (!passwordRegex.test(password)) {
        return res.status(400).json(
            "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character"
        );
    }

    if (password !== conformpassword) {
        return res.status(400).json( "Passwords do not match" );
    }

    const userExists = await findemail(email);
    if (userExists?.length) {
        return res.status(409).json("User already exists" );
    }

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));

    const data = await savedata_user(
        firstname,
        lastname,
        access,
        email,
        hashedPassword
    );

    if (!data?.affectedRows) {
        return res.status(500).json("User registration failed" );
    }

    res.status(201).json("User registered successfully" );
});


const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.json("Invalid Credentials");
    }

    const exists = await get_user_details(email);

    if (!exists[0]) {
        return res.json("Email not found");
    }

    const compare = await bcrypt.compare(password, exists[0].password);
    if (!compare) {
        return res.json("Invalid Credentials");
    }

    const payload = {
        user: { email: exists[0].email },
    };

    jwt.sign(payload, "EternalRobotics", { expiresIn: 3600000 }, (err, token) => {
        if (err) throw err;
        res.json(token);
    });
});

const myprofile = asyncHandler(async (req, res) => {
    const email = req.user.email;
    const user = await get_user_details(email);

    if (!user[0]) {
        return res.json("user logged out");
    }

    res.json(user);
});


const get_profiles = asyncHandler(async (req, res) => {
    const users = await getAllUsers();
    res.json(users);
});

const reset_password = asyncHandler(async (req, res) => {
    let { email, password } = req.body;

    if (!email || !password) {
        return res.json("Please add all fields");
    }

    const userExists = await findemail(email);
    if (!userExists[0]) {
        return res.json("User not found");
    }

    const salt = await bcrypt.genSalt(10);
    password = await bcrypt.hash(password, salt);

    await resetPassword(email, password);
    res.json(`Password for ${email} has been changed`);
});


const delete_user = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.json("Please add all fields");
    }

    const userExists = await findemail(email);
    if (!userExists[0]) {
        return res.json("User not found");
    }

    await deleteUserByEmail(email);
    res.json(`Deleted user with email (${email}).`);
});

module.exports = {
    registerUser,
    loginUser,
    myprofile,
    get_profiles,
    reset_password,
    delete_user,
};
