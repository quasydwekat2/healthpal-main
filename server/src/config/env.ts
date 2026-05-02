import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Prefer .env.local in project root if present, else fallback to .env
const rootDir = path.resolve(__dirname, "..", "..");
const localPath = path.join(rootDir, ".env.local");
const defaultPath = path.join(rootDir, ".env");

if (fs.existsSync(localPath)) {
  dotenv.config({ path: localPath });
} else {
  dotenv.config({ path: defaultPath });
}
