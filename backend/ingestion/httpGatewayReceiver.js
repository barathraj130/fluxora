// backend/ingestion/httpGatewayReceiver.js
//
// STUB for a gateway that posts HTTP webhooks instead of MQTT. When ready:
// mount an Express route (e.g. POST /api/ingest/gateway) that authenticates
// the gateway (shared secret / mTLS), parses its payload, looks up the
// light via `lights.device_eui`, and calls ONLY ingestReading()/
// ingestFault()/resolveFault() from ./index.js. Set INGESTION_SOURCE=http
// in server.js to enable.
import { Router } from "express";
// eslint-disable-next-line no-unused-vars
import { ingestReading } from "./index.js";

export function buildRouter() {
    const router = Router();
    router.post("/", (req, res) => {
        res.status(501).json({ error: "HTTP gateway ingestion is not implemented yet." });
    });
    return router;
}

export function start() {
    console.warn("httpGatewayReceiver.start() called but HTTP ingestion is not implemented yet.");
}

export function stop() {}
