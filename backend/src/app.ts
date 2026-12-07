import cors from "cors";
import express from "express";
import { allowedOrigins } from "./lib/http.js";
import { accountRouter } from "./routes/account.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { cartRouter } from "./routes/cart.js";
import { catalogRouter } from "./routes/catalog.js";
import { checkoutRouter } from "./routes/checkout.js";
import { contactRouter } from "./routes/contact.js";
import { newsletterRouter } from "./routes/newsletter.js";
import { webhooksRouter } from "./routes/webhooks.js";
import { wishlistRouter } from "./routes/wishlist.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  const origins = allowedOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origins.has(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    })
  );

  // Raw body must be parsed before express.json() for Razorpay webhook signature verification.
  app.use("/api/webhooks", webhooksRouter);

  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/account", accountRouter);
  app.use("/api/catalog", catalogRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/wishlist", wishlistRouter);
  app.use("/api/checkout", checkoutRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/contact", contactRouter);
  app.use("/api/newsletter", newsletterRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
      return res.status(400).json({ error: "The form could not be read." });
    }
    if (err && typeof err === "object" && "type" in err && (err as { type?: string }).type === "entity.too.large") {
      return res.status(413).json({ error: "This form is too large." });
    }
    console.error("Unhandled backend error", err instanceof Error ? err.name : "UnknownError");
    return res.status(500).json({ error: "We could not complete this request. Please try again." });
  });

  return app;
}
