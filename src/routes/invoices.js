"use strict";

const express = require("express");
const { query } = require("../db");
const { sendReceipt } = require("../services/mailer");

function createInvoicesRouter(config) {
  const router = express.Router();

  router.get("/", async (_req, res, next) => {
    try {
      const result = await query(
        config.databaseUrl,
        `SELECT id, customer_email, amount_cents, currency, status, created_at, paid_at, notified_at
         FROM invoices
         ORDER BY created_at DESC
         LIMIT 100`
      );
      res.json({ invoices: result.rows });
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const { customer_email, amount_cents, currency = "USD" } = req.body || {};

      if (!customer_email || typeof customer_email !== "string") {
        return res.status(400).json({ error: "customer_email is required" });
      }
      const amount = Number(amount_cents);
      if (!Number.isInteger(amount) || amount <= 0) {
        return res
          .status(400)
          .json({ error: "amount_cents must be a positive integer" });
      }
      if (typeof currency !== "string" || currency.length !== 3) {
        return res.status(400).json({ error: "currency must be a 3-letter code" });
      }

      const result = await query(
        config.databaseUrl,
        `INSERT INTO invoices (customer_email, amount_cents, currency)
         VALUES ($1, $2, $3)
         RETURNING id, customer_email, amount_cents, currency, status, created_at, paid_at, notified_at`,
        [customer_email.trim(), amount, currency.toUpperCase()]
      );
      res.status(201).json({ invoice: result.rows[0] });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:id", async (req, res, next) => {
    try {
      const result = await query(
        config.databaseUrl,
        `SELECT id, customer_email, amount_cents, currency, status, created_at, paid_at, notified_at
         FROM invoices WHERE id = $1`,
        [req.params.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "invoice not found" });
      }
      res.json({ invoice: result.rows[0] });
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/notify", async (req, res, next) => {
    try {
      const result = await query(
        config.databaseUrl,
        `SELECT id, customer_email, amount_cents, currency, status, created_at, paid_at, notified_at
         FROM invoices WHERE id = $1`,
        [req.params.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "invoice not found" });
      }

      const invoice = result.rows[0];
      if (invoice.status !== "paid") {
        return res
          .status(409)
          .json({ error: "invoice must be paid before sending a receipt" });
      }

      const delivery = await sendReceipt(config, invoice);
      await query(
        config.databaseUrl,
        `UPDATE invoices SET notified_at = now() WHERE id = $1`,
        [invoice.id]
      );

      res.json({ ok: true, delivery });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createInvoicesRouter };
