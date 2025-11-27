import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getHistory, deleteHistoryItem } from "../controllers/historyController.js";

const router = express.Router();

router.get("/", requireAuth, getHistory);
router.delete("/:id", requireAuth, deleteHistoryItem);

export default router;