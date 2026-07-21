// backend/realtime/socket.js
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/jwtConfig.js";
import { corsOptions } from "../config/socketConfig.js";

let io = null;

export function initSocket(httpServer) {
    io = new Server(httpServer, { cors: corsOptions });

    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error("Authentication token required."));
        try {
            const decoded = jwt.verify(token, jwtSecret);
            socket.user = decoded.user;
            next();
        } catch (err) {
            next(new Error("Invalid or expired token."));
        }
    });

    io.on("connection", (socket) => {
        console.log(`Socket connected: ${socket.user?.username} (${socket.id})`);
        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.user?.username} (${socket.id})`);
        });
    });

    return io;
}

function getIo() {
    if (!io) throw new Error("Socket.IO not initialized — call initSocket() first.");
    return io;
}

export function emitLightUpdate(payload) {
    getIo().emit("light:update", payload);
}

export function emitFaultNew(payload) {
    getIo().emit("fault:new", payload);
}

export function emitFaultResolved(payload) {
    getIo().emit("fault:resolved", payload);
}

export function emitCommandAck(payload) {
    getIo().emit("command:ack", payload);
}
