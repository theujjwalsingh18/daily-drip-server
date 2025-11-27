import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getTodayData } from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/today", requireAuth, getTodayData);

export default router;