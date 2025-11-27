import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { 
  getProfile, 
  updateProfile, 
  deleteAccount, 
  updateSettings, 
  getStatus
} from "../controllers/userController.js";

const router = express.Router();

router.get("/profile", requireAuth, getProfile);
router.get("/status", requireAuth, getStatus);
router.put("/settings", requireAuth, updateSettings);
router.put("/update", requireAuth, updateProfile);
router.delete("/delete", requireAuth, deleteAccount);

export default router;