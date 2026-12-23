import { closeDatabase } from '../db';
import { seedNgulikPlaywrightBatch1 } from '../server/workshop-seed.server';

async function main() {
  console.log('Seeding Ngulik Playwright Batch 1 classroom...');
  const result = await seedNgulikPlaywrightBatch1();
  console.log('Seed completed:', result);
}

main()
  .catch((error) => {
    console.error('Workshop seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
