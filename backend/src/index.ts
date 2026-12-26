import 'dotenv/config';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';
import { seedIfEmpty } from './lib/seedData.js';

const PORT = Number(process.env.PORT || 4000);
const app = createApp();

async function start() {
  await seedIfEmpty(prisma);
  app.listen(PORT, () => {
    console.log(`StockFlow API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
