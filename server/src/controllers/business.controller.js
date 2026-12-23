import { z } from "zod";
import { prisma } from "../config/db.js";

const RESERVED_SLUGS = [
  "login", "signup", "dashboard", "manage", "account", "booking",
  "list-your-business", "api", "admin", "health",
];

function isValidTimezone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const createBusinessSchema = z.object({
  name: z.string().trim().min(2, "Business name is too short"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters")
    .max(40, "Slug must be 40 characters or fewer")
    .regex(/^[a-z0-9-]+$/, "Slug can only use lowercase letters, numbers and hyphens")
    .refine((s) => !RESERVED_SLUGS.includes(s), "That slug is reserved"),
  description: z.string().trim().max(500).optional(),
  timezone: z
    .string()
    .refine(isValidTimezone, "Invalid timezone")
    .default("UTC"),
});

export async function createBusiness(req, res, next) {
  try {
    const data = createBusinessSchema.parse(req.body);

    const existing = await prisma.business.findUnique({
      where: { ownerId: req.user.id },
    });
    if (existing) {
      return res.status(409).json({ error: "You already have a business" });
    }

    const [business] = await prisma.$transaction([
      prisma.business.create({ data: { ...data, ownerId: req.user.id } }),
      prisma.user.update({
        where: { id: req.user.id },
        data: { role: "owner" },
      }),
    ]);

    res.status(201).json(business);
  } catch (err) {
    next(err);
  }
}
export async function getBusinessBySlug(req, res, next) {
  try {
    const business = await prisma.business.findUnique({
      where: { slug: req.params.slug.toLowerCase() },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        timezone: true,
        services: {
          where: { active: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!business) {
      return res.status(404).json({ error: "Business not found" });
    }
    res.json(business);
  } catch (err) {
    next(err);
  }
}