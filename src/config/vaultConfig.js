'use strict';

/**
 * Centralized Vault configuration, sourced entirely from environment
 * variables. No secrets or defaults with real values live in this file.
 *
 * Supported auth methods:
 *  - token:    VAULT_TOKEN
 *  - approle:  VAULT_ROLE_ID + VAULT_SECRET_ID
 *
 * Required/optional env vars:
 *  - VAULT_ADDR          (required) e.g. http://127.0.0.1:8200
 *  - VAULT_AUTH_METHOD   (optional) 'token' | 'approle', defaults to 'token'
 *  - VAULT_TOKEN         (required if VAULT_AUTH_METHOD=token)
 *  - VAULT_ROLE_ID       (required if VAULT_AUTH_METHOD=approle)
 *  - VAULT_SECRET_ID     (required if VAULT_AUTH_METHOD=approle)
 *  - VAULT_KV_MOUNT      (optional) defaults to 'secret'
 *  - VAULT_KV_PATH_PREFIX(optional) defaults to '' (no prefix)
 *  - VAULT_NAMESPACE     (optional) Vault Enterprise namespace
 */

function getVaultConfig(env) {
  const source = env || process.env;

  const address = source.VAULT_ADDR;
  const authMethod = (source.VAULT_AUTH_METHOD || 'token').toLowerCase();
  const kvMount = source.VAULT_KV_MOUNT || 'secret';
  const kvPathPrefix = source.VAULT_KV_PATH_PREFIX || '';
  const namespace = source.VAULT_NAMESPACE || undefined;

  const config = {
    address,
    authMethod,
    kvMount,
    kvPathPrefix,
    namespace,
    token: source.VAULT_TOKEN,
    roleId: source.VAULT_ROLE_ID,
    secretId: source.VAULT_SECRET_ID,
  };

  return config;
}

function validateVaultConfig(config) {
  const errors = [];

  if (!config.address) {
    errors.push('VAULT_ADDR is required');
  }

  if (config.authMethod === 'token') {
    if (!config.token) {
      errors.push('VAULT_TOKEN is required when VAULT_AUTH_METHOD=token');
    }
  } else if (config.authMethod === 'approle') {
    if (!config.roleId) {
      errors.push('VAULT_ROLE_ID is required when VAULT_AUTH_METHOD=approle');
    }
    if (!config.secretId) {
      errors.push('VAULT_SECRET_ID is required when VAULT_AUTH_METHOD=approle');
    }
  } else {
    errors.push(`Unsupported VAULT_AUTH_METHOD: ${config.authMethod}`);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid Vault configuration: ${errors.join('; ')}`);
  }

  return true;
}

module.exports = {
  getVaultConfig,
  validateVaultConfig,
};
