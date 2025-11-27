import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { 
  signup, 
  login, 
  googleAuth, 
  refresh, 
  logout, 
  getMe 
} from "../controllers/authController.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", requireAuth, getMe);

export default router;