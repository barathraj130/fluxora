-- Fluxora Smart Street Light Control — schema.sql
-- Idempotent: safe to run multiple times.

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    email         VARCHAR(255) UNIQUE,
    password_hash TEXT NOT NULL,
    role          VARCHAR(10) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Zones exist now (milestone 1) so lights.zone_id has a real FK, even though
-- zone management CRUD/UI is milestone 2.
CREATE TABLE IF NOT EXISTS zones (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) UNIQUE NOT NULL,
    lux_threshold INTEGER NOT NULL DEFAULT 50,
    description   TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lights (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    zone_id         INTEGER REFERENCES zones(id) ON DELETE SET NULL,
    device_eui      VARCHAR(32) UNIQUE,
    latitude        NUMERIC(9,6) NOT NULL,
    longitude       NUMERIC(9,6) NOT NULL,
    install_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    status          VARCHAR(10) NOT NULL DEFAULT 'off' CHECK (status IN ('on', 'off', 'fault', 'stale')),
    mode            VARCHAR(10) NOT NULL DEFAULT 'auto' CHECK (mode IN ('auto', 'manual')),
    brightness_pct  SMALLINT NOT NULL DEFAULT 100 CHECK (brightness_pct BETWEEN 0 AND 100),
    last_seen_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lights_zone ON lights(zone_id);

CREATE TABLE IF NOT EXISTS readings (
    id                 BIGSERIAL PRIMARY KEY,
    light_id           INTEGER NOT NULL REFERENCES lights(id) ON DELETE CASCADE,
    recorded_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    lux                NUMERIC(7,2),
    current_ma         NUMERIC(7,2),
    presence_detected  BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_readings_light_time ON readings(light_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS faults (
    id           SERIAL PRIMARY KEY,
    light_id     INTEGER NOT NULL REFERENCES lights(id) ON DELETE CASCADE,
    fault_type   VARCHAR(20) NOT NULL CHECK (fault_type IN ('no_current', 'offline', 'low_battery')),
    detected_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at  TIMESTAMPTZ,
    notes        TEXT
);
CREATE INDEX IF NOT EXISTS idx_faults_light_time ON faults(light_id, detected_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_faults_open_unique
    ON faults(light_id, fault_type) WHERE resolved_at IS NULL;

CREATE TABLE IF NOT EXISTS commands (
    id               SERIAL PRIMARY KEY,
    light_id         INTEGER NOT NULL REFERENCES lights(id) ON DELETE CASCADE,
    command_type     VARCHAR(10) NOT NULL CHECK (command_type IN ('on', 'off', 'auto')),
    brightness_pct   SMALLINT,
    issued_by        INTEGER REFERENCES users(id),
    issued_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_commands_light_time ON commands(light_id, issued_at DESC);
