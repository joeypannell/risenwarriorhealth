import Papa from "papaparse";
import * as XLSX from "xlsx";
import { z, ZodError, ZodIssue } from "zod";
import {
  orderCsvRowSchema,
  inventoryItemSchema,
  xAnalyticsRowSchema,
  paymentLogRowSchema,
} from "./schemas";
import type { Order } from "@/types";

export type ParseResult<T> = {
  valid: T[];
  rejected: Array<{ row: Record<string, unknown>; errors: ZodIssue[] }>;
  headers: string[];
};

function readFile(file: File): Promise<{ rows: Record<string, unknown>[]; headers: string[] }> {
  return new Promise((resolve, reject) => {
    const name = file.name.toLowerCase();
    const reader = new FileReader();
    if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const wb = XLSX.read(data, { type: "array" });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
          const headers = json.length ? Object.keys(json[0]) : [];
          resolve({ rows: json, headers });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const parsed = Papa.parse<Record<string, unknown>>(text, {
          header: true,
          skipEmptyLines: true,
          dynamicTyping: false,
        });
        resolve({
          rows: parsed.data,
          headers: parsed.meta.fields ?? [],
        });
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    }
  });
}

function validate<T>(
  rows: Record<string, unknown>[],
  schema: z.ZodSchema<T>
): { valid: T[]; rejected: Array<{ row: Record<string, unknown>; errors: ZodIssue[] }> } {
  const valid: T[] = [];
  const rejected: Array<{ row: Record<string, unknown>; errors: ZodIssue[] }> = [];
  for (const row of rows) {
    const result = schema.safeParse(row);
    if (result.success) valid.push(result.data);
    else rejected.push({ row, errors: result.error.issues });
  }
  return { valid, rejected };
}

// Items come in as "SKU|qty|price;SKU|qty|price" or JSON array string
function parseItemsField(raw: string): Order["items"] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed as Order["items"];
    } catch {
      /* fallthrough */
    }
  }
  return trimmed
    .split(";")
    .filter(Boolean)
    .map((chunk) => {
      const [sku, qty, unitPrice] = chunk.split("|").map((s) => s.trim());
      return {
        sku,
        qty: Number(qty) || 0,
        unitPrice: Number(unitPrice) || 0,
      };
    });
}

export async function parseOrdersFile(file: File): Promise<ParseResult<Order>> {
  const { rows, headers } = await readFile(file);
  const { valid, rejected } = validate(rows, orderCsvRowSchema);
  const orders: Order[] = valid.map((r) => ({
    id: r.id,
    createdAt: r.createdAt,
    customerHandle: r.customerHandle,
    shippingState: r.shippingState,
    shippingCountry: r.shippingCountry,
    items: parseItemsField(r.items),
    subtotal: r.subtotal,
    shipping: r.shipping,
    total: r.total,
    paymentMethod: r.paymentMethod,
    paymentConfirmedAt: r.paymentConfirmedAt ? r.paymentConfirmedAt : null,
    stage: r.stage,
    stageEnteredAt: r.stageEnteredAt,
    trackingNumber: r.trackingNumber || null,
    notes: r.notes ?? "",
  }));
  return { valid: orders, rejected, headers };
}

export async function parseInventoryFile(file: File) {
  const { rows, headers } = await readFile(file);
  const { valid, rejected } = validate(rows, inventoryItemSchema);
  return { valid, rejected, headers };
}

export async function parseXAnalyticsFile(file: File) {
  const { rows, headers } = await readFile(file);
  const { valid, rejected } = validate(rows, xAnalyticsRowSchema);
  return { valid, rejected, headers };
}

export async function parsePaymentsFile(file: File) {
  const { rows, headers } = await readFile(file);
  const { valid, rejected } = validate(rows, paymentLogRowSchema);
  return { valid, rejected, headers };
}

export function toCsv(rows: Record<string, unknown>[]): string {
  return Papa.unparse(rows);
}
