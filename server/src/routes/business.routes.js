import { Router } from "express";
import { createBusiness } from "../controllers/business.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, createBusiness);

export default router;