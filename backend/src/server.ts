
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { pool, testConnection } from "./config/db";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const allowedStatuses = [
  "Pending",
  "Contacted",
  "Rescheduled",
  "Resolved",
];

function toMysqlDate(value: unknown): string | null {
  if (!value) return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function formatShipment(row: any) {
  return {
    shipmentId: row.shipment_id,
    ndrId: row.ndr_id ?? "",
    orderId: row.order_id ?? "",
    customerName: row.customer_name ?? "",
    phone: row.phone ?? "",
    deliveryStatus: row.delivery_status ?? "Unknown",
    deliveryAttempts: Number(row.delivery_attempts ?? 0),
    ndrReason: row.ndr_reason ?? "",
    city: row.city ?? "",
    paymentMode: row.payment_mode ?? "",
    codAmount: Number(row.cod_amount ?? 0),
    brand: row.brand ?? "",
    courierRemark: row.courier_remark ?? "",
    attemptedAt: row.attempted_at ?? "",
    address: row.address ?? "",
    preferredLanguage: row.preferred_language ?? "",
  };
}

// Home
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Dellivery NDR Rescue Backend is running!",
  });
});

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      success: true,
      message: "Backend and MySQL are connected",
    });
  } catch (error) {
    console.error("Health check failed:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// NDR dataset: paginated records
app.get("/api/ndr-events", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
    const offset = (page - 1) * limit;

    const reasonCode = String(req.query.reasonCode ?? "").trim();
    const brand = String(req.query.brand ?? "").trim();

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (reasonCode) {
      conditions.push("reason_code = ?");
      params.push(reasonCode);
    }

    if (brand) {
      conditions.push("brand = ?");
      params.push(brand);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [countRows]: any = await pool.execute(
      `SELECT COUNT(*) AS total FROM ndr_events ${whereClause}`,
      params
    );

    const total = Number(countRows[0].total);

    const [rows]: any = await pool.execute(
      `SELECT
        ndr_id,
        awb,
        brand,
        reason_code,
        courier_remark,
        attempt_no,
        attempted_at,
        payment_mode,
        cod_amount,
        preferred_language,
        city
      FROM ndr_events
      ${whereClause}
      ORDER BY id ASC
      LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const data = rows.map((row: any) => ({
      ndrId: row.ndr_id,
      awb: row.awb,
      brand: row.brand ?? "",
      reasonCode: row.reason_code ?? "",
      courierRemark: row.courier_remark ?? "",
      attemptNo: Number(row.attempt_no ?? 0),
      attemptedAt: row.attempted_at ?? "",
      paymentMode: row.payment_mode ?? "",
      codAmount: Number(row.cod_amount ?? 0),
      preferredLanguage: row.preferred_language ?? "",
      city: row.city ?? "",
    }));

    res.json({
      success: true,
      count: data.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (error) {
    console.error("Get NDR events error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve NDR events",
    });
  }
});

// NDR dataset: dashboard summary
app.get("/api/ndr-events/summary", async (_req, res) => {
  try {
    const [totalRows]: any = await pool.query(
      "SELECT COUNT(*) AS total FROM ndr_events"
    );

    const [reasonRows]: any = await pool.query(
      `SELECT reason_code AS reason, COUNT(*) AS total
       FROM ndr_events
       GROUP BY reason_code
       ORDER BY total DESC`
    );

    const [brandRows]: any = await pool.query(
      `SELECT brand, COUNT(*) AS total
       FROM ndr_events
       GROUP BY brand
       ORDER BY total DESC
       LIMIT 10`
    );

    const [paymentRows]: any = await pool.query(
      `SELECT payment_mode AS paymentMode, COUNT(*) AS total
       FROM ndr_events
       GROUP BY payment_mode`
    );

    res.json({
      success: true,
      data: {
        totalEvents: Number(totalRows[0].total),
        reasonBreakdown: reasonRows.map((row: any) => ({
          reason: row.reason ?? "Unknown",
          total: Number(row.total),
        })),
        brandBreakdown: brandRows.map((row: any) => ({
          brand: row.brand ?? "Unknown",
          total: Number(row.total),
        })),
        paymentBreakdown: paymentRows.map((row: any) => ({
          paymentMode: row.paymentMode ?? "Unknown",
          total: Number(row.total),
        })),
      },
    });
  } catch (error) {
    console.error("NDR summary error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve NDR summary",
    });
  }
});

// Get all shipments
app.get("/api/shipments", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM shipments ORDER BY id DESC"
    );

    res.json({
      success: true,
      count: (rows as any[]).length,
      data: (rows as any[]).map(formatShipment),
    });
  } catch (error) {
    console.error("Get shipments error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve shipments",
    });
  }
});

// Upload/save shipments
app.post("/api/shipments", async (req, res) => {
  const shipments = Array.isArray(req.body)
    ? req.body
    : req.body?.shipments;

  if (!Array.isArray(shipments) || shipments.length === 0) {
    res.status(400).json({
      success: false,
      message: "Please provide a non-empty shipments array",
    });
    return;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const shipment of shipments) {
      if (!shipment.shipmentId) {
        throw new Error("Every shipment must have a shipmentId");
      }

      await connection.execute(
        `INSERT INTO shipments (
          shipment_id, ndr_id, order_id, customer_name, phone,
          delivery_status, delivery_attempts, ndr_reason, city,
          payment_mode, cod_amount, brand, courier_remark,
          attempted_at, address, preferred_language
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          ndr_id = VALUES(ndr_id),
          order_id = VALUES(order_id),
          customer_name = VALUES(customer_name),
          phone = VALUES(phone),
          delivery_status = VALUES(delivery_status),
          delivery_attempts = VALUES(delivery_attempts),
          ndr_reason = VALUES(ndr_reason),
          city = VALUES(city),
          payment_mode = VALUES(payment_mode),
          cod_amount = VALUES(cod_amount),
          brand = VALUES(brand),
          courier_remark = VALUES(courier_remark),
          attempted_at = VALUES(attempted_at),
          address = VALUES(address),
          preferred_language = VALUES(preferred_language)`,
        [
          String(shipment.shipmentId),
          shipment.ndrId || null,
          shipment.orderId || null,
          shipment.customerName || null,
          shipment.phone || null,
          shipment.deliveryStatus || "Unknown",
          Number(shipment.deliveryAttempts) || 0,
          shipment.ndrReason || null,
          shipment.city || null,
          shipment.paymentMode || null,
          Number(shipment.codAmount) || 0,
          shipment.brand || null,
          shipment.courierRemark || null,
          toMysqlDate(shipment.attemptedAt),
          shipment.address || null,
          shipment.preferredLanguage || null,
        ]
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Shipments saved successfully",
      count: shipments.length,
    });
  } catch (error) {
    await connection.rollback();
    console.error("Save shipments error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to save shipments",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  } finally {
    connection.release();
  }
});

// Delete all shipments and recovery records
app.delete("/api/shipments", async (_req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query("DELETE FROM recovery_records");
    await connection.query("DELETE FROM shipments");
    await connection.commit();

    res.json({
      success: true,
      message: "Shipment and recovery records cleared",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Delete shipments error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to clear shipment records",
    });
  } finally {
    connection.release();
  }
});

// Get all recovery records
app.get("/api/recovery", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM recovery_records ORDER BY updated_at DESC"
    );

    const records = (rows as any[]).map((row) => ({
      shipmentId: row.shipment_id,
      orderId: row.order_id ?? "",
      status: row.recovery_status ?? "Pending",
      updatedAt: row.updated_at ?? "",
    }));

    res.json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    console.error("Get recovery error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve recovery records",
    });
  }
});

// Update recovery status
app.put("/api/recovery/:shipmentId", async (req, res) => {
  const shipmentId = String(req.params.shipmentId ?? "");
  const orderId = String(req.body?.orderId ?? shipmentId);
  const status = String(req.body?.status ?? "");

  if (!shipmentId || !allowedStatuses.includes(status)) {
    res.status(400).json({
      success: false,
      message: "Invalid shipment ID or recovery status",
    });
    return;
  }

  try {
    await pool.execute(
      `INSERT INTO recovery_records (
        shipment_id, order_id, recovery_status
      ) VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        order_id = VALUES(order_id),
        recovery_status = VALUES(recovery_status)`,
      [shipmentId, orderId, status]
    );

    res.json({
      success: true,
      message: "Recovery status updated successfully",
      data: {
        shipmentId,
        orderId,
        status,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Update recovery error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update recovery status",
    });
  }
});

// Start server
async function startServer() {
  try {
    await testConnection();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log("Shipment, Recovery and NDR APIs are ready!");
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

startServer();
