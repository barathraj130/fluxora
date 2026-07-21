// backend/routes/authRoutes.js
import { Router } from "express";
import * as authService from "../services/authService.js";
import { authMiddleware } from "../middlewares/jwtAuthMiddleware.js";
import { loginLimiter } from "../middlewares/rateLimitMiddleware.js";

const router = Router();

router.post("/login", loginLimiter, async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
        return res.status(400).json({ error: "username and password are required." });
    }

    try {
        const result = await authService.login(username, password);
        if (!result) {
            return res.status(401).json({ error: "Invalid credentials." });
        }
        res.json(result);
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Login failed." });
    }
});

router.get("/me", authMiddleware, async (req, res) => {
    const user = await authService.getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json({ user });
});

export default router;
