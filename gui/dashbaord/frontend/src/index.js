import React from "react";
import ReactDOM from "react-dom/client";
import './fonts.css'
import './index.css';
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { AppProvider } from "./contexts/AppContext";


ReactDOM.createRoot(document.getElementById("root")).render(
    
    <BrowserRouter>

        <AppProvider>

            <App />

        </AppProvider>
        
    </BrowserRouter>
);
