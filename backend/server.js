// backend/server.js
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import http from "http";
import morgan from "morgan";

dotenv.config();

import { corsOptions } from "./config/socketConfig.js";
import { apiLimiter } from "./middlewares/rateLimitMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import lightRoutes from "./routes/lightRoutes.js";
import { initSocket } from "./realtime/socket.js";
import { runSchemaUpdates } from "./database/schemaUpdates.js";
import * as staleWatcher from "./ingestion/staleWatcher.js";
import * as mockSimulator from "./ingestion/mockSimulator.js";
import * as mqttReceiver from "./ingestion/mqttReceiver.js";

const app = express();
const httpServer = http.createServer(app);

app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan("dev"));
app.use("/api", apiLimiter);

app.get("/api/health", (req, res) => res.json({ status: "ok", uptime: process.uptime() }));
app.use("/api/auth", authRoutes);
app.use("/api/lights", lightRoutes);

initSocket(httpServer);

const PORT = process.env.PORT || 3001;

function startIngestion() {
    const source = process.env.INGESTION_SOURCE || "mock";
    if (source === "mqtt") {
        mqttReceiver.start();
    } else if (source === "mock") {
        mockSimulator.start();
    } else {
        console.warn(`Unknown INGESTION_SOURCE "${source}", defaulting to mock.`);
        mockSimulator.start();
    }
    staleWatcher.start();
}

async function bootstrap() {
    await runSchemaUpdates();
    startIngestion();
    httpServer.listen(PORT, () => {
        console.log(`Fluxora backend listening on port ${PORT}`);
    });
}

bootstrap().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
});
