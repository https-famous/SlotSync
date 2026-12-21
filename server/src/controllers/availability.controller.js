import { z } from "zod";
import { prisma } from "../config/db.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const ruleSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().regex(timeRegex, "Time must be in HH:MM format"),
    endTime: z.string().regex(timeRegex, "Time must be in HH:MM format"),
  })
  .refine((r) => r.endTime > r.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

const setSchema = z
  .object({ rules: z.array(ruleSchema).max(7) })
  .refine(
    (d) => new Set(d.rules.map((r) => r.dayOfWeek)).size === d.rules.length,
    { message: "Each day can only appear once", path: ["rules"] }
  );

export async function getMyAvailability(req, res, next) {
  try {
    const rules = await prisma.availabilityRule.findMany({
      where: { businessId: req.business.id },
      orderBy: { dayOfWeek: "asc" },
    });
    res.json(rules);
  } catch (err) {
    next(err);
  }
}

export async function setAvailability(req, res, next) {
  try {
    const { rules } = setSchema.parse(req.body);
    const businessId = req.business.id;

    await prisma.$transaction([
      prisma.availabilityRule.deleteMany({ where: { businessId } }),
      prisma.availabilityRule.createMany({
        data: rules.map((r) => ({ ...r, businessId })),
      }),
    ]);

    const saved = await prisma.availabilityRule.findMany({
      where: { businessId },
      orderBy: { dayOfWeek: "asc" },
    });
    res.json(saved);
  } catch (err) {
    next(err);
  }
}