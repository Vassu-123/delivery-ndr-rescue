
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "ndr_app",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "dellivery_ndr",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  // Local development only
  ssl: undefined,
  enableKeepAlive: true,
  authPlugins: {
    mysql_clear_password: () => () => Buffer.from(
      process.env.DB_PASSWORD || ""
    ),
  },
  // Allow MySQL RSA public key retrieval
  // only for this local development connection.
  allowPublicKeyRetrieval: true,
});

export async function testConnection() {
  const connection = await pool.getConnection();

  try {
    await connection.ping();
    console.log("MySQL Database Connected Successfully!");
  } finally {
    connection.release();
  }
}
