# Vault KV Secrets Integration

This module provides a minimal, testable integration between this application and
HashiCorp Vault's KV secrets engine (v2). It is intentionally scoped as a
first-slice proof of concept: a Vault API client, a small set of get/put helpers,
and centralized configuration sourced from environment variables. Broader
migration of existing static config/secrets to Vault is deferred to follow-up PRs.

## Files

- `src/config/vaultConfig.js` — centralizes Vault address, KV mount path, and
 auth method settings, all sourced from environment variables. No secrets are
 hardcoded here.
- `src/integrations/vault/vaultClient.js` — sets up an authenticated Vault API
 client using the configuration above. Supports token auth and AppRole auth,
 selected via environment variables.
- `src/integrations/vault/kvSecretsService.js` — exposes `getSecret(path)` and
 `putSecret(path, data)` helpers for the KV v2 engine, wrapping the Vault client
 with simple, app-friendly functions and consistent error handling.
- `test/integrations/vault/kvSecretsService.test.js` — unit tests for
 `kvSecretsService` using a mocked Vault client, covering get/put behavior and
 error handling.

## Required environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `VAULT_ADDR` | Yes | Base URL of the Vault server, e.g. `http://127.0.0.1:8200`. |
| `VAULT_KV_MOUNT` | Yes | Mount path of the KV v2 secrets engine, e.g. `secret`. |
| `VAULT_AUTH_METHOD` | Yes | Either `token` or `approle`. |
| `VAULT_TOKEN` | Required if `VAULT_AUTH_METHOD=token` | Vault token used for authentication. |
| `VAULT_ROLE_ID` | Required if `VAULT_AUTH_METHOD=approle` | AppRole role ID. |
| `VAULT_SECRET_ID` | Required if `VAULT_AUTH_METHOD=approle` | AppRole secret ID. |

See `.env.example` in the repo root for the exact variable names (values are
intentionally omitted — do not commit real secrets).

## Local development with a Vault dev server

1. Install the Vault CLI: https://developer.hashicorp.com/vault/downloads
2. Start a dev server (in-memory, unsealed, not for production use):

 ```bash
 vault server -dev
 ```

 The dev server prints a root token and the address it is listening on
 (typically `http://127.0.0.1:8200`).

3. In a separate shell, export the dev server address and root token so the
 Vault CLI can talk to it:

 ```bash
 export VAULT_ADDR='http://127.0.0.1:8200'
 export VAULT_TOKEN='<root token from step 2>'
 ```

4. The KV v2 engine is enabled by default at the `secret/` mount in dev mode.
 Write a test secret:

 ```bash
 vault kv put secret/app/config foo=bar
 ```

5. Copy `.env.example` to `.env` and fill in local values that match your dev
 server, for example:

 ```
 VAULT_ADDR=http://127.0.0.1:8200
 VAULT_KV_MOUNT=secret
 VAULT_AUTH_METHOD=token
 VAULT_TOKEN=<root token from step 2>
 ```

6. Run the app or tests as usual. The proof-of-concept config read wired into
 this PR will resolve its value via `kvSecretsService.getSecret('app/config')`
 instead of a static value.

## Using AppRole instead of a token

For environments closer to production, enable AppRole auth and set
`VAULT_AUTH_METHOD=approle` along with `VAULT_ROLE_ID` and `VAULT_SECRET_ID`.
The `vaultClient.js` module will perform the AppRole login and use the resulting
client token for subsequent KV requests. Refer to Vault's AppRole documentation
for how to generate role and secret IDs:
https://developer.hashicorp.com/vault/docs/auth/approle

## Error handling

`kvSecretsService` surfaces failures (network errors, missing secrets, auth
failures) as rejected promises with descriptive messages, rather than throwing
raw client errors, so callers can handle them consistently. See the unit tests
for the expected error-handling behavior.

## Scope and follow-ups

This PR wires a single existing config read to Vault as a proof of concept. It
does not migrate all secrets, does not add caching/renewal logic for AppRole
tokens, and does not add secret rotation handling. Those are candidates for
follow-up PRs.
