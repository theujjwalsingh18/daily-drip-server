import express from "express";
import { 
  getWeather, 
  getReverseGeo, 
  getCombined 
} from "../controllers/weatherController.js";

const router = express.Router();

router.get("/weather", getWeather);
router.get("/reverse", getReverseGeo);
router.get("/combined", getCombined);

export default router;