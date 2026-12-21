import { Router } from "express";
import {
  getMyAvailability,
  setAvailability,
} from "../controllers/availability.controller.js";
import { requireAuth, requireOwner } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireOwner);

router.get("/mine", getMyAvailability);
router.put("/", setAvailability);

export default router;