"use strict";

/**
 * Receipt mailer. Uses SMTP_* from env.
 * In local/dev we log instead of sending so the demo has no external dependency.
 * A Vault integration should supply SMTP_USER / SMTP_PASSWORD from KV.
 */
async function sendReceipt(config, invoice) {
  const message = {
    from: config.smtp.from,
    to: invoice.customer_email,
    subject: `Receipt for invoice ${invoice.id}`,
    text:
      `Thanks for your payment.\n\n` +
      `Invoice: ${invoice.id}\n` +
      `Amount: ${(invoice.amount_cents / 100).toFixed(2)} ${invoice.currency}\n` +
      `View: ${config.appBaseUrl}/invoices/${invoice.id}\n`,
  };

  if (config.nodeEnv === "production") {
    // Intentionally not wired to a real SMTP client — production transport
    // and credential injection are left for a Vault + infra PR to complete.
    console.log(
      JSON.stringify({
        event: "mail.send.skipped",
        reason: "no_smtp_transport_configured",
        host: config.smtp.host,
        to: message.to,
        invoice_id: invoice.id,
      })
    );
    return { delivered: false, mode: "stub" };
  }

  console.log(
    JSON.stringify({
      event: "mail.dev_log",
      smtp_host: config.smtp.host,
      smtp_user_set: Boolean(config.smtp.user),
      ...message,
    })
  );
  return { delivered: true, mode: "dev_log" };
}

module.exports = { sendReceipt };
