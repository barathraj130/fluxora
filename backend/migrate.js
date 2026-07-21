// backend/migrate.js — CLI: node migrate.js
import { runSchemaUpdates } from "./database/schemaUpdates.js";
import { pool } from "./database/pg.js";

runSchemaUpdates()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("Migration failed:", err);
        process.exit(1);
    });
