import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function serveStatic(app: Express) {
  // Bundled to dist/index.cjs, so the client build sits alongside it.
  const distPath = path.resolve(__dirname, "public");
  const indexPath = path.resolve(distPath, "index.html");

  if (!fs.existsSync(indexPath)) {
    throw new Error(
      `Could not find the client build at ${distPath}. Run "npm run build" first.`
    );
  }

  // Hashed asset filenames can be cached indefinitely; index.html must not be.
  app.use(
    express.static(distPath, {
      index: false,
      maxAge: "1y",
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );

  // SPA fallback for client-side routes. GET/HEAD only — anything else on an
  // unknown path is a genuine 405 rather than a silent HTML response.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexPath);
  });
}
