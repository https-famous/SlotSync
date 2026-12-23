import { Router } from "express";
import {
  listServices,
  getSlots,
  listMyServices,
  createService,
  updateService,
} from "../controllers/service.controller.js";
import { requireAuth, requireOwner } from "../middleware/auth.middleware.js";

const router = Router();

// Public
router.get("/", listServices);
router.get("/:id/slots", getSlots);

// Owner only
router.use(requireAuth, requireOwner);
router.get("/mine", listMyServices);
router.post("/", createService);
router.patch("/:id", updateService);

export default router;