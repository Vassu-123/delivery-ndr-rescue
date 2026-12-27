
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  FileSpreadsheet,
  X,
  ArrowLeft,
  CheckCircle,
  BrainCircuit,
  AlertTriangle,
  Truck,
  Target,
} from "lucide-react";

import { parseShipmentFile, type Shipment } from "../services/csvService";
import { saveShipments } from "../services/shipmentService";
import { analyzeNDR } from "../services/ndrAnalysis";
import { analyzeRescuePriority } from "../services/rescueEngine";

import "./Upload.css";

function Upload() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");
  const [shipments, setShipments] = useState<Shipment[]>([]);

  const handleFile = (file: File) => {
    const isSupported = /\.(csv|json)$/i.test(file.name);

    if (!isSupported) {
      setMessageType("error");
      setMessage("Please select a CSV or JSON file.");
      setSelectedFile(null);
      setShipments([]);
      return;
    }

    setSelectedFile(file);
    setShipments([]);
    setMessage("");
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessageType("error");
      setMessage("Please select a CSV or JSON file first.");
      return;
    }

    setIsProcessing(true);
    setMessage("");

    try {
      const text = await selectedFile.text();
      const parsedShipments = parseShipmentFile(text, selectedFile.name);

      if (parsedShipments.length === 0) {
        throw new Error("No shipment records were found in this file.");
      }

      // Save records to MySQL through the backend API.
      await saveShipments(parsedShipments);

      setShipments(parsedShipments);
      setMessageType("success");
      setMessage(
        `${parsedShipments.length} shipment records processed and saved successfully to MySQL.`
      );
    } catch (error) {
      console.error("Shipment upload failed:", error);

      setMessageType("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to process or save the selected file. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const ndrShipments = useMemo(
    () => shipments.filter((item) => item.deliveryStatus === "NDR"),
    [shipments]
  );

  const deliveredShipments = useMemo(
    () => shipments.filter((item) => item.deliveryStatus === "Delivered"),
    [shipments]
  );

  const ndrAnalysis = useMemo(() => analyzeNDR(shipments), [shipments]);

  const rescueResults = useMemo(
    () => analyzeRescuePriority(shipments),
    [shipments]
  );

  const highPriority = rescueResults.filter(
    (item) => item.priority === "High"
  ).length;

  const mediumPriority = rescueResults.filter(
    (item) => item.priority === "Medium"
  ).length;

  const lowPriority = rescueResults.filter(
    (item) => item.priority === "Low"
  ).length;

  return (
    <div className="upload-page">
      <button className="back-button" onClick={() => navigate("/dashboard")}>
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      <div className="upload-header">
        <h1>Upload Shipment Data</h1>
        <p>
          Upload CSV or JSON shipment records to identify NDR issues and analyze
          delivery performance.
        </p>
      </div>

      <div
        className={`upload-box ${isDragging ? "drag-active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
      >
        <UploadCloud size={55} />
        <h2>Drag &amp; Drop Your File Here</h2>
        <p>or choose a CSV / JSON file from your computer</p>

        <label className="choose-file-button">
          Choose File
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleFile(file);
              event.currentTarget.value = "";
            }}
          />
        </label>

        <span className="file-support">
          Supported formats: CSV and JSON
        </span>
      </div>

      {selectedFile && (
        <div className="selected-file">
          <FileSpreadsheet size={25} />

          <div className="file-info">
            <strong>{selectedFile.name}</strong>
            <span>{(selectedFile.size / 1024).toFixed(2)} KB</span>
          </div>

          <button
            className="remove-file"
            aria-label="Remove selected file"
            onClick={() => {
              setSelectedFile(null);
              setShipments([]);
              setMessage("");
            }}
          >
            <X size={20} />
          </button>
        </div>
      )}

      <button
        className="upload-submit-button"
        onClick={handleUpload}
        disabled={!selectedFile || isProcessing}
      >
        <UploadCloud size={19} />
        {isProcessing ? "Saving to MySQL..." : "Process Shipment Data"}
      </button>

      {message && (
        <p className={`upload-message ${messageType}`} role="status">
          {message}
        </p>
      )}

      {shipments.length > 0 && (
        <div className="shipment-results">
          <h2>Shipment Analytics</h2>

          <div className="shipment-stats">
            <div className="stat-card">
              <h3>{shipments.length}</h3>
              <p>Total Shipments</p>
            </div>

            <div className="stat-card">
              <h3>{ndrShipments.length}</h3>
              <p>NDR Shipments</p>
            </div>

            <div className="stat-card">
              <h3>{deliveredShipments.length}</h3>
              <p>Delivered Shipments</p>
            </div>
          </div>

          <div className="ndr-analysis-section">
            <div className="ndr-analysis-header">
              <BrainCircuit size={28} />

              <div>
                <h2>NDR Reason Analysis</h2>
                <p>
                  Failure reason distribution and suggested recovery actions
                </p>
              </div>
            </div>

            {ndrAnalysis.length > 0 ? (
              <div className="ndr-analysis-grid">
                {ndrAnalysis.map((item) => (
                  <div className="ndr-reason-card" key={item.reason}>
                    <div className="ndr-reason-top">
                      <h3>{item.reason}</h3>
                      <span className="ndr-percentage">
                        {item.percentage}%
                      </span>
                    </div>

                    <div className="ndr-count">
                      <AlertTriangle size={17} />
                      {item.count} Failed Shipments
                    </div>

                    <div className="ndr-progress">
                      <div
                        className="ndr-progress-fill"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>

                    <div className="ndr-recommendation">
                      <strong>Recommended Action</strong>
                      <p>{item.recommendation}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p>No NDR shipments found in this upload.</p>
            )}
          </div>

          <div className="rescue-section">
            <div className="rescue-header">
              <div className="rescue-title">
                <Truck size={28} />

                <div>
                  <h2>NDR Rescue Priority</h2>
                  <p>
                    Prioritize failed shipments that need follow-up.
                  </p>
                </div>
              </div>
            </div>

            <div className="rescue-summary">
              <div className="rescue-stat">
                <Target size={22} />
                <h3>{rescueResults.length}</h3>
                <p>Total NDR Cases</p>
              </div>

              <div className="rescue-stat">
                <AlertTriangle size={22} />
                <h3>{highPriority}</h3>
                <p>High Priority</p>
              </div>

              <div className="rescue-stat">
                <Target size={22} />
                <h3>{mediumPriority}</h3>
                <p>Medium Priority</p>
              </div>

              <div className="rescue-stat">
                <CheckCircle size={22} />
                <h3>{lowPriority}</h3>
                <p>Low Priority</p>
              </div>
            </div>

            <h3 className="rescue-table-heading">
              Shipment Rescue Recommendations
            </h3>

            {rescueResults.length > 0 ? (
              <div className="shipment-table-container">
                <table className="shipment-table">
                  <thead>
                    <tr>
                      <th>Order / AWB</th>
                      <th>Customer</th>
                      <th>NDR Reason</th>
                      <th>Attempts</th>
                      <th>Priority Score</th>
                      <th>Priority</th>
                      <th>Recommended Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {rescueResults.map((item) => (
                      <tr key={item.shipmentId}>
                        <td>{item.orderId}</td>
                        <td>{item.customerName}</td>
                        <td>{item.reason}</td>
                        <td>{item.attempts}</td>
                        <td>
                          <strong>{item.priorityScore}/100</strong>
                        </td>
                        <td>
                          <span
                            className={`priority-badge priority-${item.priority.toLowerCase()}`}
                          >
                            {item.priority}
                          </span>
                        </td>
                        <td>{item.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No failed shipments available for rescue.</p>
            )}
          </div>

          <h2>Shipment Records</h2>

          <div className="shipment-table-container">
            <table className="shipment-table">
              <thead>
                <tr>
                  <th>Order / AWB</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>NDR Reason</th>
                  <th>City</th>
                </tr>
              </thead>

              <tbody>
                {shipments.map((item) => (
                  <tr key={item.shipmentId}>
                    <td>{item.orderId}</td>
                    <td>{item.customerName}</td>
                    <td>
                      <span
                        className={
                          item.deliveryStatus === "NDR"
                            ? "status-ndr"
                            : "status-delivered"
                        }
                      >
                        {item.deliveryStatus}
                      </span>
                    </td>
                    <td>{item.deliveryAttempts}</td>
                    <td>{item.ndrReason || "—"}</td>
                    <td>{item.city || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            className="upload-submit-button"
            onClick={() => navigate("/ai-analysis")}
          >
            <BrainCircuit size={19} />
            View AI Shipment Analysis
          </button>
        </div>
      )}

      <div className="upload-note">
        <CheckCircle size={19} />
        <span>
          Shipment records are stored in the MySQL database and shared across
          application modules.
        </span>
      </div>
    </div>
  );
}

export default Upload;
