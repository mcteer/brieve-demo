"use strict";

const REQUIRED = [
  "DATABASE_URL",
  "WEBHOOK_SECRET",
  "SMTP_HOST",
  "SMTP_FROM",
];

function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((key) => !env[key] || env[key].trim() === "");
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        "See .env.example. In production these should come from Vault, not a .env file."
    );
  }

  return {
    port: Number(env.PORT || 3000),
    nodeEnv: env.NODE_ENV || "development",
    appBaseUrl: env.APP_BASE_URL || "http://localhost:3000",
    databaseUrl: env.DATABASE_URL,
    webhookSecret: env.WEBHOOK_SECRET,
    smtp: {
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT || 587),
      user: env.SMTP_USER || "",
      password: env.SMTP_PASSWORD || "",
      from: env.SMTP_FROM,
    },
  };
}

module.exports = { loadConfig };
