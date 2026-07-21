// backend/ingestion/mockSimulator.js
//
// Milestone-1 data source. Simulates realistic lux/current/presence
// readings for the seeded lights, plus occasional injected faults and
// silence — but only ever calls ingestReading() from ./index.js. It never
// writes SQL or touches sockets directly, so swapping this out for
// mqttReceiver.js later requires no changes anywhere else.
import { pgAll } from "../database/pg.js";
import { ingestReading } from "./index.js";

const TICK_MS = parseInt(process.env.MOCK_TICK_MS || "15000", 10);
const TIME_SCALE = parseFloat(process.env.MOCK_TIME_SCALE || "1");
const BATCH_SIZE = 4;
const FAULT_CHANCE = 0.015;
const SILENT_CHANCE = 0.01;

const randomFaultDurationMs = () => (5 + Math.random() * 10) * 60 * 1000; // 5-15 min
const randomSilentDurationMs = () => (2 + Math.random() * 6) * 60 * 1000; // 2-8 min

let timer = null;
let cursor = 0;
const faultUntil = new Map();
const silentUntil = new Map();
const lightSeeds = new Map();

function luxForTime(nowMs, lightId) {
    const scaledMs = nowMs * TIME_SCALE;
    const dayFraction = (scaledMs % 86400000) / 86400000; // 0..1 through a simulated day
    const angle = (dayFraction - 0.5) * Math.PI * 2;
    const base = Math.max(0, Math.cos(angle)) ** 1.5; // sun-like curve, peak at midday
    const seed = lightSeeds.get(lightId) ?? Math.random() * 1000;
    const noise = Math.sin(scaledMs / 60000 + seed) * 400;
    return Math.max(0, Math.round(base * 50000 + noise));
}

function isDuskOrNight(lux) {
    return lux < 5000;
}

async function tick() {
    try {
        const lights = await pgAll(
            `SELECT l.id, l.mode, l.status, z.lux_threshold
             FROM lights l LEFT JOIN zones z ON z.id = l.zone_id
             ORDER BY l.id`
        );
        if (lights.length === 0) return;

        const now = Date.now();
        const batch = [];
        for (let i = 0; i < Math.min(BATCH_SIZE, lights.length); i++) {
            batch.push(lights[cursor % lights.length]);
            cursor++;
        }

        for (const light of batch) {
            if (!lightSeeds.has(light.id)) lightSeeds.set(light.id, Math.random() * 1000);

            const silentEnd = silentUntil.get(light.id);
            if (silentEnd && now < silentEnd) continue; // simulates a dropped/offline light — staleWatcher picks this up
            if (silentEnd && now >= silentEnd) silentUntil.delete(light.id);

            const lux = luxForTime(now, light.id);
            const threshold = light.lux_threshold ?? 50;
            const commandedOn = light.mode === "manual"
                ? (light.status === "on" || light.status === "fault")
                : lux < threshold;

            let faultEnd = faultUntil.get(light.id);
            if (faultEnd && now >= faultEnd) {
                faultUntil.delete(light.id);
                faultEnd = null;
            }
            const injectingFault = Boolean(faultEnd);

            let currentMa;
            if (injectingFault) {
                currentMa = Math.round(Math.random() * 8);
            } else if (commandedOn) {
                currentMa = Math.round(380 + Math.random() * 240);
            } else {
                currentMa = Math.round(Math.random() * 4);
            }

            const presenceDetected = commandedOn && isDuskOrNight(lux) && Math.random() < 0.15;

            await ingestReading({
                lightId: light.id,
                lux,
                currentMa,
                presenceDetected,
                recordedAt: new Date(now).toISOString()
            });

            if (!injectingFault && commandedOn && Math.random() < FAULT_CHANCE) {
                faultUntil.set(light.id, now + randomFaultDurationMs());
            }
            if (!silentUntil.has(light.id) && Math.random() < SILENT_CHANCE) {
                silentUntil.set(light.id, now + randomSilentDurationMs());
            }
        }
    } catch (err) {
        console.error("mockSimulator tick failed:", err.message);
    }
}

export function start() {
    if (timer) return;
    console.log(`Mock ingestion started (tick=${TICK_MS}ms, timeScale=${TIME_SCALE}x)`);
    timer = setInterval(tick, TICK_MS);
    tick();
}

export function stop() {
    if (timer) clearInterval(timer);
    timer = null;
}
