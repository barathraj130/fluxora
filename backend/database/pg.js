// backend/database/pg.js
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { Pool } from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });

let pool;

if (process.env.DATABASE_URL) {
    pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false
    });
} else {
    pool = new Pool({
        host: process.env.DB_HOST || "127.0.0.1",
        port: parseInt(process.env.DB_PORT || "5432", 10),
        database: process.env.DB_NAME || "fluxora_db",
        user: process.env.DB_USER || "fluxora_user",
        password: process.env.DB_PASSWORD || "fluxora_pass",
        ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false
    });
}

pool.on("error", (err) => {
    console.error("Unexpected error on idle PostgreSQL client:", err.message);
});

export const pgAll = async (text, params = []) => {
    const res = await pool.query(text, params);
    return res.rows;
};

export const pgGet = async (text, params = []) => {
    const res = await pool.query(text, params);
    return res.rows[0];
};

export const pgRun = async (text, params = []) => {
    const res = await pool.query(text, params);
    return { rowCount: res.rowCount, rows: res.rows };
};

export const getClient = async () => pool.connect();

export const query = async (text, params = []) => pool.query(text, params);

export { pool };

export default { pool, query, pgAll, pgGet, pgRun, getClient };
