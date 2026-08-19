'use strict';

/**
 * Unit tests for kvSecretsService.
 *
 * The underlying Vault client (src/integrations/vault/vaultClient.js) is
 * mocked so these tests never make a real network call. We only assert on
 * the behavior of kvSecretsService: that it calls the client with the
 * expected KV v2 paths/payloads, unwraps responses correctly, and surfaces
 * errors in a predictable way.
 */

jest.mock('../../../src/integrations/vault/vaultClient');

const vaultClient = require('../../../src/integrations/vault/vaultClient');

describe('kvSecretsService', () => {
  let kvSecretsService;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();

    vaultClient.read = jest.fn();
    vaultClient.write = jest.fn();

    // Re-require after mocks are set up so the service picks up the mocked
    // client module.
    kvSecretsService = require('../../../src/integrations/vault/kvSecretsService');
  });

  describe('getSecret', () => {
    it('returns the secret data for a given path (KV v2 shape unwrapped)', async () => {
      vaultClient.read.mockResolvedValue({
        data: {
          data: { username: 'app', password: 'sup3r-secret' },
          metadata: { version: 3 },
        },
      });

      const result = await kvSecretsService.getSecret('app/config');

      expect(vaultClient.read).toHaveBeenCalledTimes(1);
      expect(vaultClient.read).toHaveBeenCalledWith(
        expect.stringContaining('app/config')
      );
      expect(result).toEqual({ username: 'app', password: 'sup3r-secret' });
    });

    it('returns null when the secret does not exist (client returns null/undefined)', async () => {
      vaultClient.read.mockResolvedValue(null);

      const result = await kvSecretsService.getSecret('missing/path');

      expect(result).toBeNull();
    });

    it('propagates a descriptive error when the client read fails', async () => {
      vaultClient.read.mockRejectedValue(new Error('permission denied'));

      await expect(kvSecretsService.getSecret('app/config')).rejects.toThrow(
        /permission denied/
      );
    });

    it('rejects when called without a path', async () => {
      await expect(kvSecretsService.getSecret()).rejects.toThrow(
        /path is required/i
      );
      expect(vaultClient.read).not.toHaveBeenCalled();
    });
  });

  describe('putSecret', () => {
    it('writes the given data to the expected KV v2 path', async () => {
      vaultClient.write.mockResolvedValue({
        data: { created_time: '2024-01-01T00:00:00Z', version: 1 },
      });

      const payload = { apiKey: 'abc123' };
      const result = await kvSecretsService.putSecret('app/config', payload);

      expect(vaultClient.write).toHaveBeenCalledTimes(1);
      expect(vaultClient.write).toHaveBeenCalledWith(
        expect.stringContaining('app/config'),
        { data: payload }
      );
      expect(result).toEqual({ version: 1 });
    });

    it('propagates a descriptive error when the client write fails', async () => {
      vaultClient.write.mockRejectedValue(new Error('connection refused'));

      await expect(
        kvSecretsService.putSecret('app/config', { apiKey: 'abc123' })
      ).rejects.toThrow(/connection refused/);
    });

    it('rejects when called without a path', async () => {
      await expect(kvSecretsService.putSecret(undefined, { a: 1 })).rejects.toThrow(
        /path is required/i
      );
      expect(vaultClient.write).not.toHaveBeenCalled();
    });

    it('rejects when called without data', async () => {
      await expect(kvSecretsService.putSecret('app/config')).rejects.toThrow(
        /data is required/i
      );
      expect(vaultClient.write).not.toHaveBeenCalled();
    });
  });
});
