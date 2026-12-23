import type { Express, RequestHandler } from "express";
import { type Server } from "http";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { storage } from "./storage";
import { CATEGORIES } from "@shared/schema";

// Read-only catalogue data — safe to cache at the edge for a few minutes.
const cacheFor = (seconds: number): RequestHandler => (_req, res, next) => {
  res.set("Cache-Control", `public, max-age=${seconds}`);
  next();
};

const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down." },
});

const idSchema = z.string().trim().min(1).max(128);

const locationsQuerySchema = z.object({
  cityId: idSchema.optional(),
  category: z.string().trim().min(1).max(64).optional(),
});

const searchQuerySchema = z.object({
  cityId: idSchema,
  q: z.string().trim().min(1).max(100),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use("/api", apiLimiter);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", uptime: Math.round(process.uptime()) });
  });

  app.get("/api/cities", cacheFor(300), async (_req, res, next) => {
    try {
      res.json(await storage.getCities());
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/cities/:id", cacheFor(300), async (req, res, next) => {
    try {
      const parsed = idSchema.safeParse(req.params.id);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid city id" });
      }
      const city = await storage.getCity(parsed.data);
      if (!city) {
        return res.status(404).json({ error: "City not found" });
      }
      res.json(city);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/categories", cacheFor(3600), (_req, res) => {
    res.json(CATEGORIES);
  });

  app.get("/api/locations", cacheFor(300), async (req, res, next) => {
    try {
      const parsed = locationsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid query parameters" });
      }
      const { cityId, category } = parsed.data;

      const locations =
        cityId && category
          ? await storage.getLocationsByCategory(cityId, category)
          : await storage.getLocations(cityId);

      res.json(locations);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/locations/:id", cacheFor(300), async (req, res, next) => {
    try {
      const parsed = idSchema.safeParse(req.params.id);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid location id" });
      }
      const location = await storage.getLocation(parsed.data);
      if (!location) {
        return res.status(404).json({ error: "Location not found" });
      }
      res.json(location);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/search", async (req, res, next) => {
    try {
      const parsed = searchQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: "cityId and q parameters are required" });
      }
      const { cityId, q } = parsed.data;
      res.json(await storage.searchLocations(cityId, q));
    } catch (error) {
      next(error);
    }
  });

  return httpServer;
}
