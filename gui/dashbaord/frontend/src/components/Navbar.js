import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import hyperviseBlue from "../images/hypervise-blue.png";

const Navbar = () => {
    const { user, logout } = useApp();
    const navigate = useNavigate();

    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    const toggle = () => setOpen((p) => !p);

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    return (
        <div className="w-full h-20 bg-white shadow-md flex items-center justify-between px-6 sticky top-0 z-50">
            <img
                src={hyperviseBlue}
                alt="Hypervise"
                className="h-9 cursor-pointer"
                onClick={() => navigate("/")}
            />

            <h1 className="text-lg font-semibold tracking-wide text-gray-800">
                VRM METAZINE PARTS INSPECTION
            </h1>

            <div className="relative" ref={dropdownRef}>
                <button onClick={toggle} className="flex items-center space-x-3">
                    <img
                        src="/vrm_logo.jpg"
                        alt="VRM"
                        className="w-10 h-10 rounded object-cover"
                    />
                    <div className="text-left">
                        <p className="text-sm font-semibold text-gray-900">
                            {user?.firstname || "User"}
                        </p>
                        <p className="text-xs text-gray-500">{user?.access || "Role"}</p>
                    </div>
                    <svg
                        className={`w-5 h-5 text-gray-600 transition-transform ${
                            open ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                    >
                        <path d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {open && (
                    <div className="absolute right-0 mt-3 w-48 bg-white rounded-md shadow-lg py-2 border border-gray-200 animate-fadeIn">
                        <button
                            onClick={() => navigate("/user")}
                            className="w-full text-left px-4 py-2 text-gray-700 text-sm hover:bg-gray-100"
                        >
                            User Portal
                        </button>
                        <button
                            onClick={handleLogout}
                            className="w-full text-left px-4 py-2 text-red-600 text-sm hover:bg-red-50"
                        >
                            Sign Out
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Navbar;
