// backend/database/schemaUpdates.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./pg.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runSchemaUpdates() {
    const schemaPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf-8");
    await pool.query(sql);
    console.log("Schema is up to date.");
}
