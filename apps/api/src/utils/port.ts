import { createServer } from 'node:net';

export const getAvailablePort = async (preferredPort: number): Promise<number> => {
  const tryPort = (port: number): Promise<number> =>
    new Promise((resolve, reject) => {
      const server = createServer();

      server.once('error', (error: NodeJS.ErrnoException) => {
        if (error.code === 'EADDRINUSE') {
          resolve(tryPort(port + 1));
          return;
        }

        reject(error);
      });

      server.listen(port, () => {
        server.close((closeError) => {
          if (closeError) {
            reject(closeError);
            return;
          }

          resolve(port);
        });
      });
    });

  return tryPort(preferredPort);
};
