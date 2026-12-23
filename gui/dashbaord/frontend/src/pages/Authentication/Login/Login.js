// src/pages/Authentication/Login/Login.jsx
import React, { useState, useEffect } from "react";
import hypervise_blue from "../../../images/hypervise-blue.png";
import hypervise_login from "../../../images/hypervise_login.png";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Button,
} from "@mui/material";
import { useApp } from "../../../contexts/AppContext";
import "./Login.css";

const Login = () => {

    const { IP_ADDRESS, setToken, isAuthenticated } = useApp();
    const navigate = useNavigate();

    const [passwordVisible, setPasswordVisible] = useState(false);
    const [openInvalidCredentialsDialog, setOpenInvalidCredentialsDialog] =
        useState(false);
    const [openEmailNotFoundDialog, setOpenEmailNotFoundDialog] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [formErrors, setFormErrors] = useState({ email: "", password: "" });

    const toggleVisibility = () => setPasswordVisible((p) => !p);

    const login = async (e) => {
        e.preventDefault();

        let errors = {};
        let valid = true;

        if (!email) {
        errors.email = "Please enter your email.";
        valid = false;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Please enter a valid email.";
        valid = false;
        }

        if (!password) {
        errors.password = "Please enter your password.";
        valid = false;
        }

        setFormErrors(errors);
        if (!valid) return;

        try {
        const res = await axios.post(`${IP_ADDRESS}/api/users/login`, {
            email,
            password,
        });

        if (res.data === "Email not found") {
            setOpenEmailNotFoundDialog(true);
            return;
        }

        if (res.data === "Invalid Credentials") {
            setOpenInvalidCredentialsDialog(true);
            return;
        }

        setToken(res.data);
        } catch (err) {
        console.error(err);
        setOpenInvalidCredentialsDialog(true);
        }
    };

    useEffect(() => {
        if (isAuthenticated) navigate("/");
    }, [isAuthenticated, navigate]);

    return (
        <>
        <div className="login_container">
            {/* LEFT IMAGE */}
            <div className="login_image_wrapper">
            <img
                src={hypervise_login}
                alt="Hypervise Login"
                className="login_image"
            />
            </div>

            {/* RIGHT FORM */}
            <div className="login_form_container">
            <div className="login_box">
                <img src={hypervise_blue} alt="Hypervise" className="login_logo" />

                <div className="login_header">
                <h1>Hi There!</h1>
                <p>Welcome Back To Hypervise Dashboard</p>
                </div>

                <form className="login_form" onSubmit={login}>
                <div className="login_field">
                    <label>Email</label>
                    <input
                    type="text"
                    placeholder="Enter your mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    />
                    {formErrors.email && (
                    <span className="error">{formErrors.email}</span>
                    )}
                </div>

                <div className="login_field password_field">
                    <label>Password</label>
                    <input
                    type={passwordVisible ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    />
                    <span className="eye_icon" onClick={toggleVisibility}>
                    {passwordVisible ? (
                        <VisibilityOutlinedIcon />
                    ) : (
                        <VisibilityOffOutlinedIcon />
                    )}
                    </span>
                    {formErrors.password && (
                    <span className="error">{formErrors.password}</span>
                    )}
                </div>

                <button className="login_button" type="submit">
                    Log in
                </button>
                </form>
            </div>
            </div>
        </div>

        {/* DIALOGS */}
        <Dialog
            open={openInvalidCredentialsDialog}
            onClose={() => setOpenInvalidCredentialsDialog(false)}
            PaperProps={{
                sx: {
                width: 420,
                borderRadius: "16px",
                padding: "8px 4px",
                boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
                },
            }}
            >
            <DialogTitle sx={{ textAlign: "center", fontWeight: 700, color: "#d32f2f" }}>
                Invalid Credentials
            </DialogTitle>

            <DialogContent sx={{ textAlign: "center", paddingTop: "8px" }}>
                <Typography sx={{ color: "#555", fontSize: "15px" }}>
                The email or password you entered is incorrect.
                <br />
                Please try again.
                </Typography>
            </DialogContent>

            <DialogActions sx={{ justifyContent: "center", paddingBottom: "16px" }}>
                <Button
                onClick={() => setOpenInvalidCredentialsDialog(false)}
                variant="contained"
                sx={{
                    borderRadius: "8px",
                    textTransform: "none",
                    padding: "6px 24px",
                    fontWeight: 600,
                    backgroundColor: "#1e2d5b",

                    "&:hover": {
                    backgroundColor: "#16224a",
                    },
                }}
                >
                Okay
                </Button>
            </DialogActions>
        </Dialog>


        <Dialog
            open={openEmailNotFoundDialog}
            onClose={() => setOpenEmailNotFoundDialog(false)}
            PaperProps={{
                sx: {
                width: 420,
                borderRadius: "16px",
                padding: "8px 4px",
                boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
                },
            }}
            >
            <DialogTitle sx={{ textAlign: "center", fontWeight: 700, color: "#ed6c02" }}>
                Email Not Found
            </DialogTitle>

            <DialogContent sx={{ textAlign: "center", paddingTop: "8px" }}>
                <Typography sx={{ color: "#555", fontSize: "15px" }}>
                The email address you entered does not exist.
                <br />
                Please check and try again.
                </Typography>
            </DialogContent>

            <DialogActions sx={{ justifyContent: "center", paddingBottom: "16px" }}>
                <Button
                onClick={() => setOpenEmailNotFoundDialog(false)}
                variant="contained"
                color="warning"
                sx={{
                    borderRadius: "8px",
                    textTransform: "none",
                    padding: "6px 24px",
                    fontWeight: 600,
                    backgroundColor: "#1e2d5b",

                    "&:hover": {
                    backgroundColor: "#16224a",
                    },
                }}
                >
                Got it
                </Button>
            </DialogActions>
        </Dialog>

        </>
    );
};

export default Login;
