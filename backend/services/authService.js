// backend/services/authService.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pgGet } from "../database/pg.js";
import { jwtSecret, tokenExpiry } from "../config/jwtConfig.js";

export async function login(username, password) {
    const row = await pgGet("SELECT * FROM users WHERE username = $1", [username]);
    if (!row) return null;

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) return null;

    const user = { id: row.id, username: row.username, email: row.email, role: row.role };
    const token = jwt.sign({ user }, jwtSecret, { expiresIn: tokenExpiry });
    return { token, user };
}

export async function getUserById(id) {
    const row = await pgGet("SELECT id, username, email, role FROM users WHERE id = $1", [id]);
    return row || null;
}
