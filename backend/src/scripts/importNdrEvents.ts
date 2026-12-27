import fs from "node:fs";
import path from "node:path";
import { pool } from "../config/db";

interface NdrEvent {
  ndr_id: string;
  awb: string;
  brand?: string;
  reason_code?: string;
  courier_remark?: string;
  attempt_no?: number;
  attempted_at?: string;
  payment_mode?: string;
  cod_amount?: number;
  customer: {
    name?: string;
    phone?: string | number;
    preferred_language?: string | null;
  };
  address: {
    line1?: string;
    city?: string;
    pincode?: string | number;
  };
}

async function importNdrEvents() {
  const connection = await pool.getConnection();

  try {
    const filePath = path.resolve(
      process.cwd(),
      "data",
      "ndr_events.jsonl"
    );

    if (!fs.existsSync(filePath)) {
      throw new Error("Dataset file not found: " + filePath);
    }

    const lines = fs
      .readFileSync(filePath, "utf-8")
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

    const records: NdrEvent[] = lines.map((line, index) => {
      try {
        return JSON.parse(line) as NdrEvent;
      } catch {
        throw new Error(`Invalid JSON on line ${index + 1}`);
      }
    });

    if (records.length !== 2000) {
      throw new Error(
        `Expected 2000 records, found ${records.length}`
      );
    }

    const ndrIds = new Set<string>();
    const awbs = new Set<string>();

    for (const record of records) {
      if (
        !record.ndr_id ||
        !record.awb ||
        !record.customer ||
        !record.address
      ) {
        throw new Error("A record is missing required fields.");
      }

      if (ndrIds.has(record.ndr_id)) {
        throw new Error("Duplicate NDR ID found.");
      }

      if (awbs.has(record.awb)) {
        throw new Error("Duplicate AWB found.");
      }

      ndrIds.add(record.ndr_id);
      awbs.add(record.awb);
    }

    await connection.beginTransaction();

    const [existingRows]: any = await connection.query(
      "SELECT COUNT(*) AS total FROM ndr_events"
    );

    if (Number(existingRows[0].total) !== 0) {
      throw new Error(
        "ndr_events is not empty. Import cancelled to prevent duplicates."
      );
    }

    const columns = [
      "ndr_id",
      "awb",
      "brand",
      "reason_code",
      "courier_remark",
      "attempt_no",
      "attempted_at",
      "payment_mode",
      "cod_amount",
      "customer_name",
      "phone",
      "preferred_language",
      "address_line1",
      "city",
      "pincode",
    ];

    const rows = records.map((record) => {
      let attemptedAt: string | null = null;

      if (record.attempted_at) {
        const date = new Date(record.attempted_at);

        if (Number.isNaN(date.getTime())) {
          throw new Error("Invalid attempted_at date found.");
        }

        attemptedAt = date.toISOString()
          .slice(0, 19)
          .replace("T", " ");
      }

      return [
        record.ndr_id,
        record.awb,
        record.brand ?? null,
        record.reason_code ?? null,
        record.courier_remark ?? null,
        Number(record.attempt_no ?? 0),
        attemptedAt,
        record.payment_mode ?? null,
        Number(record.cod_amount ?? 0),
        record.customer.name ?? null,
        record.customer.phone == null
          ? null
          : String(record.customer.phone),
        record.customer.preferred_language ?? null,
        record.address.line1 ?? null,
        record.address.city ?? null,
        record.address.pincode == null
          ? null
          : String(record.address.pincode),
      ];
    });

    const columnSql = columns.map((column) => `\`${column}\``).join(", ");

    const batchSize = 200;

    for (let start = 0; start < rows.length; start += batchSize) {
      const batch = rows.slice(start, start + batchSize);

      const placeholders = batch
        .map(() => `(${columns.map(() => "?").join(", ")})`)
        .join(", ");

      const values = batch.flat();

      await connection.query(
        `INSERT INTO ndr_events (${columnSql}) VALUES ${placeholders}`,
        values
      );

      console.log(
        `Imported ${Math.min(start + batch.length, rows.length)} / ${rows.length} records`
      );
    }

    const [finalRows]: any = await connection.query(
      "SELECT COUNT(*) AS total FROM ndr_events"
    );

    const importedCount = Number(finalRows[0].total);

    if (importedCount !== 2000) {
      throw new Error(
        `Verification failed. Expected 2000, found ${importedCount}.`
      );
    }

    await connection.commit();

    console.log("NDR dataset imported successfully!");
    console.log("Total imported records:", importedCount);
  } catch (error) {
    await connection.rollback();
    console.error("Import failed. Database transaction rolled back.");

    if (error instanceof Error) {
      console.error(error.message);
    }

    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

importNdrEvents();