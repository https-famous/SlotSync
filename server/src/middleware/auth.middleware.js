import { prisma } from "../config/db.js";
import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }

  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    req.user = { id: payload.id };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
export async function requireOwner(req, res, next) {
  try {
    const business = await prisma.business.findUnique({
      where: { ownerId: req.user.id },
    });
    if (!business) {
      return res.status(403).json({ error: "Business account required" });
    }
    req.business = business;
    next();
  } catch (err) {
    next(err);
  }
}