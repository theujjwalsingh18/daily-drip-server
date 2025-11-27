import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { 
  telegramInit, 
  telegramVerify, 
  telegramToggle, 
  telegramDisconnect 
} from "../controllers/telegramController.js";

const router = express.Router();


router.post("/init", requireAuth, telegramInit);
router.post("/verify", telegramVerify);
router.put("/toggle", requireAuth, telegramToggle);
router.post("/disconnect", requireAuth, telegramDisconnect);

export default router;