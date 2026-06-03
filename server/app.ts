import { Hono } from "hono";
import {
  authorsRoutes,
  booksRoutes,
  entriesRoutes,
  tagsRoutes,
} from "./routes";

export const app = new Hono()
  .basePath("/api")
  .route("/entries", entriesRoutes)
  .route("/books", booksRoutes)
  .route("/authors", authorsRoutes)
  .route("/tags", tagsRoutes)
  .get("/health", (c) => c.json({ ok: true }));

export type AppType = typeof app;
