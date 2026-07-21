// backend/middlewares/jwtAuthMiddleware.js
import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/jwtConfig.js";

export const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    let token = "";

    if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({ error: "Authentication token required." });
    }

    try {
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded.user;
        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired token." });
    }
};

export default authMiddleware;
