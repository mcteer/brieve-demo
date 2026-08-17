"""
Vault KV Secrets Engine integration.

This module provides a thin wrapper around HashiCorp Vault's KV secrets
engine (v2) using the `hvac` client library. It centralizes authentication,
secret retrieval, and secret writing so the rest of the application does not
need to deal with Vault specifics directly.

Environment variables expected:
    VAULT_ADDR          - Base URL of the Vault server (e.g. https://vault.example.com:8200)
    VAULT_TOKEN         - Static token for authentication (alternative to AppRole)
    VAULT_ROLE_ID       - AppRole role_id (optional, alternative auth method)
    VAULT_SECRET_ID     - AppRole secret_id (optional, alternative auth method)
    VAULT_KV_MOUNT_POINT- Mount point of the KV engine (default: 'secret')
"""

import os
import logging
from typing import Any, Dict, Optional

try:
    import hvac
except ImportError as exc:  # pragma: no cover
    raise ImportError(
        "The 'hvac' package is required for Vault integration. "
        "Install it with `pip install hvac`."
    ) from exc

logger = logging.getLogger(__name__)


class VaultConfigError(Exception):
    """Raised when Vault client configuration is invalid or incomplete."""


class VaultClient:
    """Wrapper around hvac.Client for KV v2 secrets engine operations."""

    def __init__(
        self,
        url: Optional[str] = None,
        token: Optional[str] = None,
        role_id: Optional[str] = None,
        secret_id: Optional[str] = None,
        mount_point: Optional[str] = None,
    ) -> None:
        self.url = url or os.environ.get("VAULT_ADDR")
        self.mount_point = mount_point or os.environ.get("VAULT_KV_MOUNT_POINT", "secret")

        if not self.url:
            raise VaultConfigError("VAULT_ADDR must be set to connect to Vault.")

        self._client = hvac.Client(url=self.url)

        token = token or os.environ.get("VAULT_TOKEN")
        role_id = role_id or os.environ.get("VAULT_ROLE_ID")
        secret_id = secret_id or os.environ.get("VAULT_SECRET_ID")

        if token:
            self._client.token = token
        elif role_id and secret_id:
            self._authenticate_approle(role_id, secret_id)
        else:
            raise VaultConfigError(
                "Either VAULT_TOKEN or both VAULT_ROLE_ID and VAULT_SECRET_ID "
                "must be provided for Vault authentication."
            )

        if not self._client.is_authenticated():
            raise VaultConfigError("Failed to authenticate with Vault using provided credentials.")

    def _authenticate_approle(self, role_id: str, secret_id: str) -> None:
        """Authenticate to Vault using the AppRole auth method."""
        response = self._client.auth.approle.login(role_id=role_id, secret_id=secret_id)
        client_token = response["auth"]["client_token"]
        self._client.token = client_token
        logger.debug("Authenticated to Vault via AppRole.")

    def read_secret(self, path: str) -> Dict[str, Any]:
        """
        Read a secret from the KV v2 engine.

        Args:
            path: The secret path relative to the mount point (e.g. 'app/database').

        Returns:
            A dictionary of the secret's key-value data.

        Raises:
            hvac.exceptions.InvalidPath: If the secret does not exist.
        """
        response = self._client.secrets.kv.v2.read_secret_version(
            path=path, mount_point=self.mount_point
        )
        data = response["data"]["data"]
        logger.debug("Read secret from Vault at path '%s'.", path)
        return data

    def write_secret(self, path: str, secret: Dict[str, Any]) -> None:
        """
        Write (create or update) a secret in the KV v2 engine.

        Args:
            path: The secret path relative to the mount point.
            secret: Dictionary of key-value pairs to store.
        """
        self._client.secrets.kv.v2.create_or_update_secret(
            path=path, secret=secret, mount_point=self.mount_point
        )
        logger.debug("Wrote secret to Vault at path '%s'.", path)

    def delete_secret(self, path: str) -> None:
        """Permanently delete all versions and metadata for a secret path."""
        self._client.secrets.kv.v2.delete_metadata_and_all_versions(
            path=path, mount_point=self.mount_point
        )
        logger.debug("Deleted secret from Vault at path '%s'.", path)

    def list_secrets(self, path: str = "") -> Dict[str, Any]:
        """List secret keys under a given path."""
        response = self._client.secrets.kv.v2.list_secrets(
            path=path, mount_point=self.mount_point
        )
        return response.get("data", {})


_vault_client: Optional[VaultClient] = None


def get_vault_client() -> VaultClient:
    """Return a lazily-initialized singleton VaultClient instance."""
    global _vault_client
    if _vault_client is None:
        _vault_client = VaultClient()
    return _vault_client
