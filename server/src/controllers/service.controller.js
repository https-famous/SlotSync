import { z } from "zod";
import { prisma } from "../config/db.js";

const baseSchema = z.object({
  name: z.string().trim().min(2, "Service name is too short"),
  description: z.string().trim().max(500).optional(),
  category: z.enum(["haircuts", "massage", "coaching", "consulting", "other"]),
  durationMin: z
    .number()
    .int("Duration must be a whole number")
    .min(5, "Duration must be at least 5 minutes")
    .max(480, "Duration must be 8 hours or less"),
  priceCents: z.number().int().min(0, "Price cannot be negative"),
  depositCents: z.number().int().min(50, "Deposit must be at least 50 cents"),
  active: z.boolean().optional(),
});

const createSchema = baseSchema.refine(
  (d) => d.depositCents <= d.priceCents,
  { message: "Deposit cannot be more than the price", path: ["depositCents"] }
);

const updateSchema = baseSchema.partial();

export async function listMyServices(req, res, next) {
  try {
    const services = await prisma.service.findMany({
      where: { businessId: req.business.id },
      orderBy: { createdAt: "asc" },
    });
    res.json(services);
  } catch (err) {
    next(err);
  }
}

export async function createService(req, res, next) {
  try {
    const data = createSchema.parse(req.body);
    const service = await prisma.service.create({
      data: { ...data, businessId: req.business.id },
    });
    res.status(201).json(service);
  } catch (err) {
    next(err);
  }
}

export async function updateService(req, res, next) {
  try {
    const data = updateSchema.parse(req.body);

    const existing = await prisma.service.findFirst({
      where: { id: req.params.id, businessId: req.business.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Service not found" });
    }

    const price = data.priceCents ?? existing.priceCents;
    const deposit = data.depositCents ?? existing.depositCents;
    if (deposit > price) {
      return res
        .status(400)
        .json({ error: "Deposit cannot be more than the price", field: "depositCents" });
    }

    const service = await prisma.service.update({
      where: { id: existing.id },
      data,
    });
    res.json(service);
  } catch (err) {
    next(err);
  }
}