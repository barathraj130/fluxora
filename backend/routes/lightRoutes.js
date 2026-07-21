// backend/routes/lightRoutes.js
import { Router } from "express";
import { authMiddleware } from "../middlewares/jwtAuthMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";
import * as lightService from "../services/lightService.js";
import * as readingService from "../services/readingService.js";
import * as faultService from "../services/faultService.js";
import * as commandService from "../services/commandService.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
    try {
        const lights = await lightService.listLights();
        res.json({ lights });
    } catch (err) {
        console.error("List lights failed:", err);
        res.status(500).json({ error: "Failed to list lights." });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const light = await lightService.getLightDetail(req.params.id);
        if (!light) return res.status(404).json({ error: "Light not found." });
        res.json({ light });
    } catch (err) {
        console.error("Get light failed:", err);
        res.status(500).json({ error: "Failed to load light." });
    }
});

router.get("/:id/readings", async (req, res) => {
    try {
        const hours = Math.min(parseInt(req.query.hours, 10) || 24, 168);
        const readings = await readingService.getReadingsHistory(req.params.id, hours);
        res.json({ readings });
    } catch (err) {
        console.error("Get readings failed:", err);
        res.status(500).json({ error: "Failed to load readings." });
    }
});

router.get("/:id/faults", async (req, res) => {
    try {
        const status = ["all", "open", "resolved"].includes(req.query.status) ? req.query.status : "all";
        const faults = await faultService.getFaultHistory(req.params.id, status);
        res.json({ faults });
    } catch (err) {
        console.error("Get faults failed:", err);
        res.status(500).json({ error: "Failed to load faults." });
    }
});

router.post("/:id/command", requireRole("admin"), async (req, res) => {
    const { command_type: commandType, brightness_pct: brightnessPct } = req.body || {};
    if (!["on", "off", "auto"].includes(commandType)) {
        return res.status(400).json({ error: "command_type must be 'on', 'off', or 'auto'." });
    }

    try {
        const result = await commandService.issueCommand({
            lightId: req.params.id,
            commandType,
            brightnessPct: brightnessPct ?? null,
            issuedBy: req.user.id
        });
        if (!result) return res.status(404).json({ error: "Light not found." });
        res.json(result);
    } catch (err) {
        console.error("Issue command failed:", err);
        res.status(500).json({ error: "Failed to issue command." });
    }
});

export default router;
