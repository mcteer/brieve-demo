"use strict";

const express = require("express");
const { query } = require("../db");
const { verifySignature } = require("../services/webhook");

function createWebhooksRouter(config) {
  const router = express.Router();

  // Raw body required for HMAC verification — mounted with express.raw in index.js
  router.post("/payment", async (req, res, next) => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(JSON.stringify(req.body || {}));

      const signature = req.get("X-Webhook-Signature");
      if (!verifySignature(rawBody, signature, config.webhookSecret)) {
        return res.status(401).json({ error: "invalid webhook signature" });
      }

      let payload;
      try {
        payload = JSON.parse(rawBody.toString("utf8"));
      } catch {
        return res.status(400).json({ error: "invalid JSON body" });
      }

      const invoiceId = payload.invoice_id;
      if (!invoiceId) {
        return res.status(400).json({ error: "invoice_id is required" });
      }

      const result = await query(
        config.databaseUrl,
        `UPDATE invoices
         SET status = 'paid', paid_at = COALESCE(paid_at, now())
         WHERE id = $1 AND status = 'open'
         RETURNING id, customer_email, amount_cents, currency, status, created_at, paid_at, notified_at`,
        [invoiceId]
      );

      if (result.rows.length === 0) {
        const existing = await query(
          config.databaseUrl,
          `SELECT id, status FROM invoices WHERE id = $1`,
          [invoiceId]
        );
        if (existing.rows.length === 0) {
          return res.status(404).json({ error: "invoice not found" });
        }
        return res.status(200).json({
          ok: true,
          invoice: existing.rows[0],
          note: "already processed",
        });
      }

      res.json({ ok: true, invoice: result.rows[0] });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createWebhooksRouter };
