import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import axiosClient from '../api';
import { Header } from "../components/Header/Header";
import AuthModal from "../components/AuthModal/AuthModal";
import AppDashboard from "../Dashboard/Dashboard";
import AppVacancies from "../Jobs/AppVacancies";
import Home from "../home/AppHome";
import ManagerDashboard from "../ManagerDashboard/ManagerDashboard";



export const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const navigate = useNavigate();



  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) { setLoading(false); return; }

      try {
        const response = await axiosClient.get("/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("authToken");
        setUser(null);
      } finally { setLoading(false); }
    };
    checkAuth();
  }, []);

  if (loading) {
    return <div className="loading-screen">Загрузка...</div>;
  }

  const logout = () => {
    setUser(null);
    localStorage.removeItem("authToken");
    navigate("/");
  };


  return (
    <>
      <Header user={user} onLogout={logout} onLoginClick={() => setIsAuthOpen(true)} />

      {isAuthOpen && (
        <AuthModal
          onClose={() => setIsAuthOpen(false)}
          onSuccess={async (tokenData) => {
            const token = tokenData.access_token;
            localStorage.setItem("authToken", token);

            try {
              const response = await axiosClient.get("/auth/me", {
                headers: {
                  Authorization: `Bearer ${token}`
                }
              });

              setUser(response.data);
              setIsAuthOpen(false);
              navigate("/dashboard");
            } catch (error) {
              console.error("Ошибка при получении профиля:", error);
            }
          }}
        />
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/vacancies" element={<AppVacancies />} />
        <Route
          path="/dashboard"
          element={
            user ? (
              user.role === "manager" ? (
                <ManagerDashboard user={user} />
              ) : (
                <AppDashboard user={user} />
              )
            ) : (
              <Navigate to="/" />
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};
export default App;