import "./env";
import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import compression from "compression";
import helmet from "helmet";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";

const isProduction = process.env.NODE_ENV === "production";

const app = express();
const httpServer = createServer(app);

// --- RAW BODY SUPPORT (for webhooks etc.)
declare module "http" {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

// Behind a load balancer (Render/Railway/Fly/Heroku) so req.ip and
// req.protocol reflect the original client rather than the proxy.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    // The client pulls map tiles, Google Fonts and Unsplash imagery from
    // third-party origins, so the default restrictive CSP would break it.
    contentSecurityPolicy: isProduction
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
            imgSrc: ["'self'", "data:", "blob:", "https:"],
            connectSrc: [
              "'self'",
              "https://nominatim.openstreetmap.org",
              "https://router.project-osrm.org",
            ],
            frameAncestors: ["'none'"],
            objectSrc: ["'none'"],
          },
        }
      : false,
    // Cross-origin tiles and Unsplash images are loaded without CORP headers.
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(compression());

app.use(
  express.json({
    limit: "100kb",
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf;
    },
  })
);

app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// --- SIMPLE LOGGER
export function log(message: string, source = "express") {
  const time = new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  console.log(`${time} [${source}] ${message}`);
}

// --- API REQUEST LOGGER
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  if (!path.startsWith("/api")) return next();

  const originalJson = res.json.bind(res);
  let responseBody: unknown;

  res.json = (body: unknown) => {
    responseBody = body;
    return originalJson(body);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    let line = `${req.method} ${path} ${res.statusCode} (${duration}ms)`;
    // Response bodies are only useful while developing, and a full location
    // list would flood production logs.
    if (!isProduction && responseBody !== undefined) {
      const serialized = JSON.stringify(responseBody);
      line += ` :: ${serialized.length > 200 ? `${serialized.slice(0, 200)}…` : serialized}`;
    }
    log(line);
  });

  next();
});

(async () => {
  // --- REGISTER API ROUTES
  await registerRoutes(httpServer, app);

  // Unknown /api routes must return JSON, not the SPA shell.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // --- FRONTEND (Vite in dev, static in prod)
  if (isProduction) {
    serveStatic(app);
  } else {
    // Kept as a runtime-resolved specifier so the bundler never pulls the
    // Vite dev server into the production build.
    const viteModulePath = "./vite";
    const { setupVite } = await import(/* @vite-ignore */ viteModulePath);
    await setupVite(httpServer, app);
  }

  // --- GLOBAL ERROR HANDLER (must be registered last)
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message =
      status >= 500 && isProduction
        ? "Internal Server Error"
        : err.message || "Internal Server Error";

    log(`${status} ${err.message || err}`, "error");
    if (!isProduction && err.stack) console.error(err.stack);

    if (res.headersSent) return;
    res.status(status).json({ error: message });
  });

  // --- SERVER START
  const PORT = parseInt(process.env.PORT || "5000", 10);
  // Container platforms route traffic to the container IP, so production must
  // listen on every interface. Local dev stays on loopback.
  const HOST = process.env.HOST || (isProduction ? "0.0.0.0" : "127.0.0.1");

  httpServer.listen(PORT, HOST, () => {
    log(`Server running at http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  });

  const shutdown = (signal: string) => {
    log(`${signal} received, closing server`);
    httpServer.close(() => process.exit(0));
    // Force-exit if connections refuse to drain.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
})().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
