// backend/ingestion/mqttReceiver.js
//
// STUB for the real LoRa gateway integration. When ready to go live:
// 1. `npm install mqtt` and connect to the gateway's broker here.
// 2. Subscribe to the gateway's uplink topic(s).
// 3. Parse the LoRa payload, look up the light via `lights.device_eui`.
// 4. Call ONLY ingestReading()/ingestFault()/resolveFault() from ./index.js —
//    never write SQL or emit sockets directly, so routes/services/frontend
//    stay untouched.
// 5. In server.js, set INGESTION_SOURCE=mqtt to start this instead of the
//    mock simulator.
// eslint-disable-next-line no-unused-vars
import { ingestReading } from "./index.js";

export function start() {
    console.warn("mqttReceiver.start() called but MQTT ingestion is not implemented yet. Falling back to no-op.");
}

export function stop() {}
