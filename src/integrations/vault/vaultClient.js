'use strict';

/**
 * vaultClient.js
 *
 * Sets up an authenticated Vault API client using existing env-based
 * configuration (see src/config/vaultConfig.js). Supports token auth and
 * AppRole auth, selected via VAULT_AUTH_METHOD.
 *
 * This module exposes a single async factory, getVaultClient(), which
 * returns a lazily-initialized, cached `node-vault` client instance that is
 * already authenticated (client.token is set).
 */

const vault = require('node-vault');
const vaultConfig = require('../../config/vaultConfig');

let cachedClient = null;
let cachedClientPromise = null;

/**
 * Authenticate a freshly constructed node-vault client instance according
 * to the configured auth method, mutating/returning the client with its
 * token set.
 */
async function authenticate(client) {
  const { authMethod, token, appRole } = vaultConfig;

  if (authMethod === 'token') {
    if (!token) {
      throw new Error(
        'VAULT_TOKEN is required when VAULT_AUTH_METHOD=token'
      );
    }
    client.token = token;
    return client;
  }

  if (authMethod === 'approle') {
    const { roleId, secretId } = appRole;
    if (!roleId || !secretId) {
      throw new Error(
        'VAULT_ROLE_ID and VAULT_SECRET_ID are required when ' +
          'VAULT_AUTH_METHOD=approle'
      );
    }

    const result = await client.approleLogin({
      role_id: roleId,
      secret_id: secretId,
    });

    const clientToken = result && result.auth && result.auth.client_token;

    if (!clientToken) {
      throw new Error('AppRole login did not return a client token');
    }

    client.token = clientToken;
    return client;
  }

  throw new Error(`Unsupported VAULT_AUTH_METHOD: ${authMethod}`);
}

/**
 * Build and authenticate a new Vault client instance. Not cached; primarily
 * useful for tests or callers that want an isolated instance.
 */
async function createVaultClient() {
  if (!vaultConfig.address) {
    throw new Error('VAULT_ADDR is required to create a Vault client');
  }

  const client = vault({
    apiVersion: 'v1',
    endpoint: vaultConfig.address,
    requestOptions: {
      timeout: vaultConfig.requestTimeoutMs,
    },
  });

  await authenticate(client);

  return client;
}

/**
 * Return a cached, authenticated Vault client, creating it on first use.
 * Concurrent callers during initialization share the same in-flight
 * promise so we don't authenticate multiple times.
 */
async function getVaultClient() {
  if (cachedClient) {
    return cachedClient;
  }

  if (!cachedClientPromise) {
    cachedClientPromise = createVaultClient()
      .then((client) => {
        cachedClient = client;
        return client;
      })
      .catch((err) => {
        // Allow a later call to retry instead of caching a failure forever.
        cachedClientPromise = null;
        throw err;
      });
  }

  return cachedClientPromise;
}

/**
 * Reset the cached client. Intended for tests.
 */
function _resetVaultClientCache() {
  cachedClient = null;
  cachedClientPromise = null;
}

module.exports = {
  getVaultClient,
  createVaultClient,
  _resetVaultClientCache,
};
