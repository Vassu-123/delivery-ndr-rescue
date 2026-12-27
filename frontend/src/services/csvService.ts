export type DeliveryStatus =
  | "NDR"
  | "Delivered"
  | "In Transit"
  | "Cancelled"
  | "Unknown";

/**
 * Canonical shipment shape used by every frontend module.
 * CSV and the original Dellivery JSON records are normalized into this shape.
 */
export interface Shipment {
  shipmentId: string;
  ndrId: string;
  orderId: string;
  customerName: string;
  phone: string;
  deliveryStatus: DeliveryStatus;
  deliveryAttempts: number;
  ndrReason: string;
  city: string;
  paymentMode: string;
  codAmount: number;
  brand: string;
  courierRemark: string;
  attemptedAt: string;
  address: string;
  preferredLanguage: string;
}

type UnknownRecord = Record<string, unknown>;

const toText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
};

const toNumber = (value: unknown): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(toText(value).replace(/[,₹\s]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalizeKey = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");

const getValue = (
  record: UnknownRecord,
  aliases: string[],
  nestedRecords: UnknownRecord[] = []
): unknown => {
  const lookup = new Map<string, unknown>();

  for (const [key, value] of Object.entries(record)) {
    lookup.set(normalizeKey(key), value);
  }

  for (const nested of nestedRecords) {
    for (const [key, value] of Object.entries(nested)) {
      lookup.set(normalizeKey(key), value);
    }
  }

  for (const alias of aliases) {
    const value = lookup.get(normalizeKey(alias));
    if (value !== undefined && value !== null && value !== "") return value;
  }

  return "";
};

const normalizeDeliveryStatus = (
  rawStatus: string,
  hasFailureReason: boolean
): DeliveryStatus => {
  const status = rawStatus.toLowerCase().replace(/[_-]/g, " ").trim();

  if (["delivered", "success", "successfully delivered"].includes(status)) {
    return "Delivered";
  }

  if (
    ["ndr", "failed", "failed delivery", "undelivered", "non delivery", "non delivery report"].includes(status)
  ) {
    return "NDR";
  }

  if (["in transit", "intransit", "out for delivery", "picked up", "shipped"].includes(status)) {
    return "In Transit";
  }

  if (["cancelled", "canceled", "returned", "rto"].includes(status)) {
    return "Cancelled";
  }

  // Original NDR pilot exports may omit a delivery_status column but include
  // an NDR id or a failure reason_code/courier remark.
  if (hasFailureReason) return "NDR";

  return "Unknown";
};

const normalizeRecord = (record: UnknownRecord, index: number): Shipment | null => {
  const customerValue = getValue(record, ["customer"]);
  const addressValue = getValue(record, ["address"]);

  const customer =
    customerValue && typeof customerValue === "object"
      ? (customerValue as UnknownRecord)
      : {};
  const addressObject =
    addressValue && typeof addressValue === "object"
      ? (addressValue as UnknownRecord)
      : {};

  const nested = [customer, addressObject];

  const ndrId = toText(
    getValue(record, ["ndr_id", "ndrId", "ndr id", "report_id", "reportId"])
  );

  const orderId = toText(
    getValue(record, [
      "Order_ID",
      "order_id",
      "orderId",
      "awb",
      "tracking_id",
      "trackingId",
      "waybill",
      "shipment_id",
      "shipmentId",
    ])
  );

  if (!orderId && !ndrId) return null;

  const reasonCode = toText(
    getValue(record, ["NDR_Reason", "ndr_reason", "reason", "reason_code", "reasonCode"])
  );
  const courierRemark = toText(
    getValue(record, ["courier_remark", "courierRemark", "delivery_remark", "remark"])
  );
  const hasFailureReason = Boolean(reasonCode || courierRemark || ndrId);

  const rawStatus = toText(
    getValue(record, ["Delivery_Status", "delivery_status", "deliveryStatus", "shipment_status", "status"])
  );

  const deliveryStatus = normalizeDeliveryStatus(rawStatus, hasFailureReason);
  const attemptedAt = toText(
    getValue(record, ["attempted_at", "attemptedAt", "attempt_date", "attemptDate", "created_at"])
  );

  const shipmentId = ndrId || `${orderId}-${attemptedAt || index + 1}`;

  const address = toText(
    getValue(record, ["address", "full_address", "delivery_address", "address_line", "addressLine"], nested)
  ) ||
    [
      toText(getValue(addressObject, ["line1", "address1", "street", "street1"])),
      toText(getValue(addressObject, ["line2", "address2", "area"])),
      toText(getValue(addressObject, ["city", "district"])),
      toText(getValue(addressObject, ["state", "province"])),
      toText(getValue(addressObject, ["pincode", "postal_code", "zip"])),
    ]
      .filter(Boolean)
      .join(", ");

  return {
    shipmentId,
    ndrId,
    orderId: orderId || ndrId,
    customerName: toText(
      getValue(record, ["Customer_Name", "customer_name", "customerName", "name", "full_name"], nested)
    ) || "Unknown Customer",
    phone: toText(
      getValue(record, ["Phone", "phone", "mobile", "mobile_number", "phone_number"], nested)
    ),
    deliveryStatus,
    deliveryAttempts: Math.max(
      0,
      toNumber(
        getValue(record, ["Delivery_Attempts", "delivery_attempts", "attempt_no", "attemptNo", "attempts"])
      )
    ),
    ndrReason: reasonCode || courierRemark || (deliveryStatus === "NDR" ? "Unknown" : ""),
    city: toText(getValue(record, ["City", "city", "town"], nested)) ||
      toText(getValue(addressObject, ["city", "district"])),
    paymentMode: toText(
      getValue(record, ["Payment_Mode", "payment_mode", "paymentMode", "payment_type"])
    ) || "Unknown",
    codAmount: toNumber(getValue(record, ["cod_amount", "codAmount", "cod", "amount"])),
    brand: toText(getValue(record, ["brand", "merchant", "seller"])),
    courierRemark,
    attemptedAt,
    address,
    preferredLanguage: toText(
      getValue(record, ["preferred_language", "preferredLanguage", "language"], nested)
    ),
  };
};

/** Parse CSV including quoted commas and escaped quotation marks. */
const parseCSVRows = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);

  if (inQuotes) {
    throw new Error("CSV contains an unclosed quotation mark.");
  }

  return rows;
};

export const parseCSV = (text: string): Shipment[] => {
  if (!text.trim()) {
    throw new Error("CSV file is empty.");
  }

  const rows = parseCSVRows(text);
  if (rows.length < 2) {
    throw new Error("CSV file contains no shipment records.");
  }

  const headers = rows[0].map((header) => header.trim());
  const normalizedHeaders = new Set(headers.map(normalizeKey));
  const hasIdentifier = [
    "orderid",
    "awb",
    "trackingid",
    "shipmentid",
    "ndrid",
  ].some((key) => normalizedHeaders.has(key));

  if (!hasIdentifier) {
    throw new Error(
      "CSV is missing an identifier column. Add Order_ID, awb, shipment_id or ndr_id."
    );
  }

  const records = rows.slice(1).map((values) => {
    const record: UnknownRecord = {};
    headers.forEach((header, index) => {
      record[header] = values[index] ?? "";
    });
    return record;
  });

  const shipments = records
    .map((record, index) => normalizeRecord(record, index))
    .filter((shipment): shipment is Shipment => shipment !== null);

  if (shipments.length === 0) {
    throw new Error("No valid shipment records were found in the CSV file.");
  }

  return shipments;
};

const extractJSONRecords = (value: unknown): UnknownRecord[] => {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is UnknownRecord => Boolean(item) && typeof item === "object" && !Array.isArray(item)
    );
  }

  if (value && typeof value === "object") {
    const object = value as UnknownRecord;
    for (const key of ["shipments", "records", "data", "results", "ndr_records"]) {
      const candidate = object[key];
      if (Array.isArray(candidate)) return extractJSONRecords(candidate);
    }
    return [object];
  }

  return [];
};

export const parseJSON = (text: string): Shipment[] => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON file. Please check the file format.");
  }

  const records = extractJSONRecords(parsed);
  const shipments = records
    .map((record, index) => normalizeRecord(record, index))
    .filter((shipment): shipment is Shipment => shipment !== null);

  if (shipments.length === 0) {
    throw new Error("No valid shipment records were found in the JSON file.");
  }

  return shipments;
};

export const parseShipmentFile = (text: string, fileName: string): Shipment[] => {
  const extension = fileName.toLowerCase().split(".").pop();
  const trimmed = text.trim();

  if (extension === "json" || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    return parseJSON(text);
  }

  return parseCSV(text);
};
