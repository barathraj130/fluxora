// backend/config/jwtConfig.js
import dotenv from "dotenv";
dotenv.config();

export const jwtSecret = process.env.JWT_SECRET || "fluxora_dev_secret_change_me";
export const tokenExpiry = process.env.JWT_EXPIRY || "24h";

export default { jwtSecret, tokenExpiry };
