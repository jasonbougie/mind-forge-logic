import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const STORE_DIR = join(homedir(), ".brighton");
const STORE_FILE = join(STORE_DIR, "ms-token-cache.json");

export function loadCache(): string {
  if (!existsSync(STORE_FILE)) return "";
  try {
    return readFileSync(STORE_FILE, "utf8");
  } catch {
    return "";
  }
}

export function saveCache(serialized: string): void {
  mkdirSync(STORE_DIR, { recursive: true });
  writeFileSync(STORE_FILE, serialized, { mode: 0o600 });
}

export function clearCache(): void {
  if (existsSync(STORE_FILE)) writeFileSync(STORE_FILE, "", { mode: 0o600 });
}
