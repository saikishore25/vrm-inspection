import React from "react";
import { Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard/Dashboard";
import Analytics from "./pages/Analytics/Analytics";
import Reports from "./pages/Reports/Reports";
import Configure from "./pages/Configure/Configure";
import Search from "./pages/Search/Search";

import Login from "./pages/Authentication/Login/Login";
import ChangePassword from "./pages/Authentication/ChangePassword/ChangePassword";
import UserManagement from "./pages/Authentication/UserManagaement/UserManagement";

import Inspection from "./pages/Inspection/Inspection";
import InspectionDetails from "./pages/InspectionDetails/InspectionDetails";
import UserSelection from "./pages/UserSelection/UserSelectionPage";

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

const App = () => {

    return (
        <>
        
            <Routes>

                <Route element={<ProtectedRoute />}>

                    <Route element={<DashboardLayout />}>
                        <Route path="/dashboard">
                            <Route index element={<Dashboard />} />
                            <Route path="analytics" element={<Analytics />} />
                            <Route path="reports" element={<Reports />} />
                            <Route path="configure" element={<Configure />} />
                            <Route path="search" element={<Search />} />
                        </Route>

                        <Route path="/user" element={<UserManagement />} />
                    </Route>

                    <Route path="/inspection" element={<Inspection />} />
                    <Route path="/inspection/:id" element={<InspectionDetails />} />
                    <Route path="/reset" element={<ChangePassword />} />
                    <Route path="/" element={<UserSelection />} />

                </Route>

                <Route path="/login" element={<Login />} />

            </Routes>
        </>
    );
};

export default App;
