'use strict';

/**
 * Vault KV secrets engine integration.
 *
 * Uses the HTTP API directly (via node-vault style requests) so this module
 * has no hard dependency beyond a fetch-capable runtime. Reads configuration
 * from environment variables so it can be wired into any deployment target.
 *
 * Required environment variables:
 *   VAULT_ADDR        - e.g. https://vault.example.com:8200
 *   VAULT_TOKEN        - token with read access to the configured KV mount
 *   VAULT_KV_MOUNT      - mount path for the KV engine (default: "secret")
 *   VAULT_KV_VERSION      - "1" or "2" (default: "2")
 */

const DEFAULT_MOUNT = process.env.VAULT_KV_MOUNT || 'secret';
const KV_VERSION = process.env.VAULT_KV_VERSION || '2';

function getConfig() {
  const addr = process.env.VAULT_ADDR;
  const token = process.env.VAULT_TOKEN;

  if (!addr) {
    throw new Error('VAULT_ADDR is not set');
  }
  if (!token) {
    throw new Error('VAULT_TOKEN is not set');
  }

  return { addr: addr.replace(/\/$/, ''), token };
}

function buildPath(mount, secretPath) {
  const cleanPath = secretPath.replace(/^\//, '');
  if (KV_VERSION === '2') {
    return `${mount}/data/${cleanPath}`;
  }
  return `${mount}/${cleanPath}`;
}

/**
 * Reads a secret from the configured KV mount.
 *
 * @param {string} secretPath - path under the mount, e.g. "myapp/db"
 * @param {object} [options]
 * @param {string} [options.mount] - override the default mount
 * @returns {Promise<object>} the secret's key/value data
 */
async function readSecret(secretPath, options = {}) {
  const { addr, token } = getConfig();
  const mount = options.mount || DEFAULT_MOUNT;
  const apiPath = buildPath(mount, secretPath);
  const url = `${addr}/v1/${apiPath}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'X-Vault-Token': token,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Vault read failed for "${secretPath}": ${response.status} ${response.statusText} ${body}`
    );
  }

  const json = await response.json();
  return KV_VERSION === '2' ? json.data.data : json.data;
}

/**
 * Writes a secret to the configured KV mount.
 *
 * @param {string} secretPath - path under the mount, e.g. "myapp/db"
 * @param {object} data - key/value pairs to store
 * @param {object} [options]
 * @param {string} [options.mount] - override the default mount
 * @returns {Promise<void>}
 */
async function writeSecret(secretPath, data, options = {}) {
  const { addr, token } = getConfig();
  const mount = options.mount || DEFAULT_MOUNT;
  const apiPath = buildPath(mount, secretPath);
  const url = `${addr}/v1/${apiPath}`;

  const payload = KV_VERSION === '2' ? { data } : data;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'X-Vault-Token': token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Vault write failed for "${secretPath}": ${response.status} ${response.statusText} ${body}`
    );
  }
}

module.exports = {
  readSecret,
  writeSecret,
};
