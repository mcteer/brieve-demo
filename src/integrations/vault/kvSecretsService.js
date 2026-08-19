'use strict';

/**
 * kvSecretsService.js
 *
 * Minimal read/write helpers for HashiCorp Vault's KV v2 secrets engine.
 * This module depends on an already-configured Vault API client (see
 * vaultClient.js) and the mount path settings centralized in
 * src/config/vaultConfig.js.
 *
 * KV v2 wraps secret data under a `data` key on write and returns it
 * nested under `data.data` on read (the outer `data` is the API envelope,
 * the inner `data` is the actual secret payload). This module hides that
 * detail from callers.
 */

const { mountPath } = require('../../config/vaultConfig');

/**
 * Build the KV v2 API path for a given logical secret path.
 * e.g. mount "secret", path "app/config" -> "secret/data/app/config"
 */
function buildDataPath(secretPath) {
 if (!secretPath || typeof secretPath !== 'string') {
 throw new TypeError('secretPath must be a non-empty string');
 }
 const normalized = secretPath.replace(/^\/+/, '');
 return `${mountPath}/data/${normalized}`;
}

/**
 * Read a secret from Vault's KV v2 engine.
 *
 * @param {object} vaultClient - authenticated client from vaultClient.js,
 * expected to expose a `read(path)` method returning a Promise.
 * @param {string} secretPath - logical path under the KV mount, e.g. "app/config".
 * @returns {Promise<object>} the secret's data payload (key/value pairs).
 * @throws {Error} if the client call fails or the response is malformed.
 */
async function getSecret(vaultClient, secretPath) {
 if (!vaultClient || typeof vaultClient.read !== 'function') {
 throw new TypeError('vaultClient must implement a read(path) method');
 }

 const apiPath = buildDataPath(secretPath);

 let response;
 try {
 response = await vaultClient.read(apiPath);
 } catch (err) {
 throw new Error(`Failed to read secret at "${secretPath}": ${err.message}`);
 }

 if (!response || !response.data || !response.data.data) {
 throw new Error(`Malformed response reading secret at "${secretPath}": missing data.data`);
 }

 return response.data.data;
}

/**
 * Write (create or update) a secret in Vault's KV v2 engine.
 *
 * @param {object} vaultClient - authenticated client from vaultClient.js,
 * expected to expose a `write(path, body)` method returning a Promise.
 * @param {string} secretPath - logical path under the KV mount, e.g. "app/config".
 * @param {object} data - key/value pairs to store as the secret payload.
 * @returns {Promise<object>} the raw write response from Vault.
 * @throws {Error} if the client call fails or input is invalid.
 */
async function putSecret(vaultClient, secretPath, data) {
 if (!vaultClient || typeof vaultClient.write !== 'function') {
 throw new TypeError('vaultClient must implement a write(path, body) method');
 }
 if (!data || typeof data !== 'object' || Array.isArray(data)) {
 throw new TypeError('data must be a plain object of key/value secret pairs');
 }

 const apiPath = buildDataPath(secretPath);

 try {
 const response = await vaultClient.write(apiPath, { data });
 return response;
 } catch (err) {
 throw new Error(`Failed to write secret at "${secretPath}": ${err.message}`);
 }
}

module.exports = {
 getSecret,
 putSecret,
 buildDataPath,
};
