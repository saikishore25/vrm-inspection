// src/components/ProtectedRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useApp } from "../contexts/AppContext";

const ProtectedRoute = () => {
    
    const { isAuthenticated } = useApp();

    if(!isAuthenticated){

        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
