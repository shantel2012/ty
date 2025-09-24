// src/components/BackendStatus.jsx
import React, { useState, useEffect } from "react";
import api from "../services/api"; // make sure this points to your API helper

const BackendStatus = () => {
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("Checking backend connection...");

  useEffect(() => {
    checkBackendStatus();
  }, []);

  const checkBackendStatus = async () => {
    setStatus("checking");
    setMessage("Checking backend connection...");
    try {
      await api.healthCheck(); // your API health check function
      setStatus("connected");
      setMessage("✅ Backend connected successfully");
    } catch (error) {
      setStatus("disconnected");
      setMessage("❌ Backend not available - using fallback");
      console.error("Backend connection failed:", error);
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "connected":
        return "text-green-600 bg-green-50 border-green-200";
      case "disconnected":
        return "text-red-600 bg-red-50 border-red-200";
      default:
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
    }
  };

  return (
    <div className={`p-3 rounded-lg border text-sm font-medium ${getStatusColor()}`}>
      <span>{message}</span>
      {status === "disconnected" && (
        <button
          onClick={checkBackendStatus}
          className="ml-2 text-xs underline hover:no-underline"
        >
          Retry
        </button>
      )}
    </div>
  );
};

export default BackendStatus;
