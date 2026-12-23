import { z } from "zod";
import { prisma } from "../config/db.js";
import { DateTime } from "luxon";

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
const searchSchema = z.object({
  category: z
    .enum(["haircuts", "massage", "coaching", "consulting", "other"])
    .optional(),
  q: z.string().trim().max(100).optional(),
});

export async function listServices(req, res, next) {
  try {
    const { category, q } = searchSchema.parse({
      category: req.query.category || undefined,
      q: req.query.q || undefined,
    });

    const services = await prisma.service.findMany({
      where: {
        active: true,
        ...(category && { category }),
        ...(q && {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { business: { name: { contains: q, mode: "insensitive" } } },
          ],
        }),
      },
      include: { business: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json(services);
  } catch (err) {
    next(err);
  }
}


const MIN_NOTICE_MIN = 60;
const MAX_DAYS_AHEAD = 60;

const slotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
});

export async function getSlots(req, res, next) {
  try {
    const { date } = slotsQuerySchema.parse({ date: req.query.date });

    const service = await prisma.service.findFirst({
      where: { id: req.params.id, active: true },
      include: { business: { select: { timezone: true } } },
    });
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }

    const timezone = service.business.timezone;
    const day = DateTime.fromISO(date, { zone: timezone });
    if (!day.isValid) {
      return res.status(400).json({ error: "Invalid date", field: "date" });
    }
    if (day > DateTime.now().plus({ days: MAX_DAYS_AHEAD })) {
      return res.status(400).json({
        error: `You can book up to ${MAX_DAYS_AHEAD} days ahead`,
        field: "date",
      });
    }

    const result = { date, timezone, durationMin: service.durationMin, slots: [] };

    const rule = await prisma.availabilityRule.findUnique({
      where: {
        businessId_dayOfWeek: {
          businessId: service.businessId,
          dayOfWeek: day.weekday % 7,
        },
      },
    });
    if (!rule) return res.json(result);

    const open = DateTime.fromISO(`${date}T${rule.startTime}`, { zone: timezone });
    const close = DateTime.fromISO(`${date}T${rule.endTime}`, { zone: timezone });

    const booked = await prisma.booking.findMany({
      where: {
        businessId: service.businessId,
        status: { in: ["pending", "confirmed"] },
        startAt: { lt: close.toJSDate() },
        endAt: { gt: open.toJSDate() },
      },
      select: { startAt: true, endAt: true },
    });

    const earliest = DateTime.now().plus({ minutes: MIN_NOTICE_MIN });
    let start = open;
    while (start.plus({ minutes: service.durationMin }) <= close) {
      const end = start.plus({ minutes: service.durationMin });
      const clash = booked.some(
        (b) =>
          start.toMillis() < b.endAt.getTime() &&
          end.toMillis() > b.startAt.getTime()
      );
      if (!clash && start >= earliest) {
        result.slots.push(start.toUTC().toISO());
      }
      start = end;
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
}