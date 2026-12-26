/* eslint-disable security/detect-non-literal-fs-filename -- fixed repository handout paths only; no request data is used. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '..');
const handoutSlugs = [
  'sesi-0',
  'sesi-1',
  'sesi-2',
  'sesi-3',
  'sesi-4',
  'sesi-5',
  'sesi-6',
] as const;

export async function generateWorkshopHandouts() {
  const handouts: Record<string, string> = {};

  for (const slug of handoutSlugs) {
    const filePath = join(
      repositoryRoot,
      'docs',
      'workshops',
      'handouts',
      `${slug}.md`,
    );
    const content = await readFile(filePath, 'utf8');
    // eslint-disable-next-line security/detect-object-injection -- slug comes from the explicit allowlist above.
    handouts[slug] = content.trim();
  }

  const outputPath = join(
    repositoryRoot,
    'src',
    'server',
    'generated',
    'workshop-handouts.json',
  );
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(handouts, null, 2)}\n`, 'utf8');

  console.log(
    `Generated ${handoutSlugs.length} workshop handouts -> ${outputPath}`,
  );
}

if (import.meta.main) {
  await generateWorkshopHandouts();
}
