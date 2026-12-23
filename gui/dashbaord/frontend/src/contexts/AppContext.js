// src/contexts/AppContext.jsx
import React, { createContext, useState, useEffect, useContext } from "react";
import axios from "axios";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {

    const hostname = window.location.hostname
    const ip_address = process.env.REACT_APP_REACT_IP_ADDRESS
    const backend_port = process.env.REACT_APP_REACT_BACKEND_PORT
    const IP_ADDRESS = `http://${hostname ?? ip_address ?? 'localhost'}:${backend_port ?? 5000}`;

    const [token, setToken] = useState(() => localStorage.getItem("token") || "null");
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("user");
        return savedUser && savedUser !== "null" ? JSON.parse(savedUser) : null;
    });
    
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        const saved = localStorage.getItem("isAuthenticated");
        return saved === "true" ? true : false;
    });

    useEffect(() => {
        localStorage.setItem("token", token ?? "null");
    }, [token]);

    useEffect(() => {
        localStorage.setItem("user", user ? JSON.stringify(user) : "null");
    }, [user]);

    useEffect(() => {
        localStorage.setItem("isAuthenticated", isAuthenticated ? "true" : "false");
    }, [isAuthenticated]);

    const logout = () => {
        setToken("null");
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem("dashboardDate");
        localStorage.removeItem("analyticsfromDate");
        localStorage.removeItem("analyticstoDate");
        localStorage.removeItem("reportsfromDate");
        localStorage.removeItem("reportstoDate");


    };

    useEffect(() => {
        const loadProfile = async () => {
            if (!token || token === "null") {
                logout();
                return;
            }

            try {
                const res = await axios.get(IP_ADDRESS + "/api/users/myprofile", {
                    headers: { "x-token": token }
                });

                // console.log("Response", res)

                if (
                    res.data === "Invalid Credentials" ||
                    res.data === "User logged out" ||
                    !res.data
                ) {
                    logout();
                    return;
                }

                const profile = Array.isArray(res.data) ? res.data[0] : res.data;

                setUser(profile);
                setIsAuthenticated(true);

            } catch (err) {
                logout();
            }
        };

        loadProfile();
    }, [token]);

    return (
        <AppContext.Provider
            value={{
                IP_ADDRESS,
                token,
                setToken,
                user,
                isAuthenticated,
                logout
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => useContext(AppContext);
