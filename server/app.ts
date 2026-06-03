import { Hono } from "hono";
import {
  authorsRoutes,
  booksRoutes,
  entriesRoutes,
  exportRoutes,
  importRoutes,
  tagsRoutes,
} from "./routes";

export const app = new Hono()
  .basePath("/api")
  .route("/entries", entriesRoutes)
  .route("/books", booksRoutes)
  .route("/authors", authorsRoutes)
  .route("/tags", tagsRoutes)
  .route("/export", exportRoutes)
  .route("/import", importRoutes)
  .get("/health", (c) => c.json({ ok: true }));

export type AppType = typeof app;
