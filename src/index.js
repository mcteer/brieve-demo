"use strict";

require("dotenv").config();

const express = require("express");
const { loadConfig } = require("./config");
const { getPool, closePool } = require("./db");
const { createInvoicesRouter } = require("./routes/invoices");
const { createWebhooksRouter } = require("./routes/webhooks");

async function main() {
  const config = loadConfig();
  const app = express();

  app.get("/health", async (_req, res) => {
    try {
      await getPool(config.databaseUrl).query("SELECT 1");
      res.json({ status: "ok" });
    } catch (err) {
      res.status(503).json({ status: "degraded", error: err.message });
    }
  });

  // Webhooks need the raw body for HMAC; JSON parser for everything else.
  app.use(
    "/webhooks",
    express.raw({ type: "application/json" }),
    createWebhooksRouter(config)
  );
  app.use(express.json());
  app.use("/invoices", createInvoicesRouter(config));

  app.use((err, _req, res, _next) => {
    console.error(JSON.stringify({ event: "request.error", message: err.message }));
    res.status(500).json({ error: "internal_error" });
  });

  const server = app.listen(config.port, () => {
    console.log(
      JSON.stringify({
        event: "server.start",
        port: config.port,
        env: config.nodeEnv,
        note: "Secrets are loaded from process environment (see .env.example).",
      })
    );
  });

  const shutdown = async (signal) => {
    console.log(JSON.stringify({ event: "server.shutdown", signal }));
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
