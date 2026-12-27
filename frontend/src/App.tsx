
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import AIAnalysis from "./pages/AIAnalysis";
import Recommendations from "./pages/Recommendations";
import RescueTracking from "./pages/RescueTracking";
import Analytics from "./pages/Analytics";

import { loadShipmentsFromBackend } from "./services/shipmentService";
import { loadRecoveryRecordsFromBackend } from "./services/recoveryService";

function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function initializeApp() {
      try {
        await Promise.all([
          loadShipmentsFromBackend(),
          loadRecoveryRecordsFromBackend(),
        ]);

        console.log("Application data loaded from MySQL!");
      } catch (error) {
        console.error("Unable to load application data:", error);
      } finally {
        setReady(true);
      }
    }

    initializeApp();
  }, []);

  if (!ready) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        color: "white",
        fontFamily: "Arial, sans-serif",
        gap: "12px"
      }}>
        <h2>Dellivery NDR Rescue</h2>
        <p>Loading shipment data...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/upload" element={<Upload />} />
      <Route path="/ai-analysis" element={<AIAnalysis />} />
      <Route path="/recommendations" element={<Recommendations />} />
      <Route path="/rescue-tracking" element={<RescueTracking />} />
      <Route path="/analytics" element={<Analytics />} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
