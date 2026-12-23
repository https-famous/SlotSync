import { Router } from "express";
import {
  createBusiness,
  getBusinessBySlug,
} from "../controllers/business.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/:slug", getBusinessBySlug);
router.post("/", requireAuth, createBusiness);

export default router;