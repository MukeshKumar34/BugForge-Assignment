import { createServer } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { getAvailablePort } from '../src/utils/port.js';

const servers: ReturnType<typeof createServer>[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        }),
    ),
  );
});

describe('getAvailablePort', () => {
  it('skips an occupied port and selects the next free one', async () => {
    const blocker = createServer();
    const requestedPort = 4300;

    await new Promise<void>((resolve) => blocker.listen(requestedPort, resolve));
    servers.push(blocker);

    const selectedPort = await getAvailablePort(requestedPort);

    expect(selectedPort).toBe(requestedPort + 1);
  });
});
