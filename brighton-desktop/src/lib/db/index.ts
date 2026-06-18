import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Offer, ParsedOffer } from "../offers/types";

const DB_DIR = join(homedir(), ".brighton");
const DB_FILE = join(DB_DIR, "offers.db");

let db: Database.Database | null = null;

function open(): Database.Database {
  if (db) return db;
  mkdirSync(DB_DIR, { recursive: true });
  db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.exec(`
    create table if not exists offers (
      id text primary key,
      message_id text unique not null,
      received_at text not null,
      from_name text,
      from_address text,
      subject text,
      body_preview text not null,
      parsed_json text not null,
      supplier_id integer,
      status text not null default 'pending',
      created_at text not null default (datetime('now')),
      margin_overrides_json text
    );
    create index if not exists offers_received_at on offers(received_at desc);
    create index if not exists offers_status on offers(status);
  `);
  return db;
}

export function upsertOffer(o: {
  id: string;
  messageId: string;
  receivedAt: string;
  fromName: string | null;
  fromAddress: string | null;
  subject: string | null;
  bodyPreview: string;
  parsed: ParsedOffer;
  supplierId: number | null;
}): void {
  open()
    .prepare(
      `insert into offers (id, message_id, received_at, from_name, from_address, subject, body_preview, parsed_json, supplier_id)
       values (@id, @messageId, @receivedAt, @fromName, @fromAddress, @subject, @bodyPreview, @parsedJson, @supplierId)
       on conflict(message_id) do nothing`,
    )
    .run({
      id: o.id,
      messageId: o.messageId,
      receivedAt: o.receivedAt,
      fromName: o.fromName,
      fromAddress: o.fromAddress,
      subject: o.subject,
      bodyPreview: o.bodyPreview,
      parsedJson: JSON.stringify(o.parsed),
      supplierId: o.supplierId,
    });
}

export function listOffers(status?: "pending" | "drafted" | "skipped"): Offer[] {
  const sql = status
    ? "select * from offers where status = ? order by received_at desc limit 200"
    : "select * from offers order by received_at desc limit 200";
  const rows = (status ? open().prepare(sql).all(status) : open().prepare(sql).all()) as Record<string, unknown>[];
  return rows.map(rowToOffer);
}

export function getOffer(id: string): Offer | null {
  const row = open().prepare("select * from offers where id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? rowToOffer(row) : null;
}

export function updateOfferParsed(id: string, parsed: ParsedOffer, supplierId: number | null): void {
  open()
    .prepare("update offers set parsed_json = ?, supplier_id = ? where id = ?")
    .run(JSON.stringify(parsed), supplierId, id);
}

export function setOfferStatus(id: string, status: "pending" | "drafted" | "skipped"): void {
  open().prepare("update offers set status = ? where id = ?").run(status, id);
}

export function knownMessageIds(): Set<string> {
  const rows = open().prepare("select message_id from offers").all() as { message_id: string }[];
  return new Set(rows.map((r) => r.message_id));
}

function rowToOffer(row: Record<string, unknown>): Offer {
  return {
    id: row.id as string,
    messageId: row.message_id as string,
    receivedAt: row.received_at as string,
    fromName: (row.from_name as string | null) ?? null,
    fromAddress: (row.from_address as string | null) ?? null,
    subject: (row.subject as string | null) ?? null,
    bodyPreview: row.body_preview as string,
    parsed: JSON.parse(row.parsed_json as string),
    supplierId: (row.supplier_id as number | null) ?? null,
    status: row.status as Offer["status"],
    createdAt: row.created_at as string,
  };
}
