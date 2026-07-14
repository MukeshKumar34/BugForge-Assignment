import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { getAvailablePort } from './utils/port.js';

export const start = async () => {
  await connectDatabase();
  const port = await getAvailablePort(env.API_PORT);

  if (port !== env.API_PORT) {
    console.warn(`Port ${env.API_PORT} is busy. Falling back to ${port}.`);
  }

  createApp().listen(port, () => console.log(`BugForge API listening on ${port}`));
};

if (process.argv[1]?.includes('server.ts') || process.argv[1]?.endsWith('server.js')) {
  void start();
}
