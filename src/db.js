"use strict";

const { Pool } = require("pg");

let pool;

function getPool(databaseUrl) {
  if (!pool) {
    // DATABASE_URL is read once at boot from process env.
    // A Vault integration would refresh credentials (especially dynamic DB leases) here.
    pool = new Pool({ connectionString: databaseUrl });
  }
  return pool;
}

async function query(databaseUrl, text, params) {
  return getPool(databaseUrl).query(text, params);
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = { getPool, query, closePool };
