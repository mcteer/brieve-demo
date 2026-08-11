"use strict";

const crypto = require("crypto");

/**
 * Verify X-Webhook-Signature: sha256=<hex hmac of raw body>.
 * WEBHOOK_SECRET is loaded from env today; Vault KV is the intended source.
 */
function verifySignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || typeof signatureHeader !== "string") {
    return false;
  }

  const expected =
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const provided = Buffer.from(signatureHeader);
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length) {
    return false;
  }
  return crypto.timingSafeEqual(provided, wanted);
}

function signBody(rawBody, secret) {
  return (
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody).digest("hex")
  );
}

module.exports = { verifySignature, signBody };
