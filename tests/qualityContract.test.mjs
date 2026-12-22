import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('quality-critical contracts are present', () => {
  const apiRoutes = [
    'src/app/api/feed/route.ts',
    'src/app/api/export/route.ts',
    'src/app/api/flags/route.ts',
    'src/app/api/admin/resources/route.ts',
    'src/app/api/admin/flags/route.ts',
    'src/app/api/teams/resources/route.ts',
    'src/app/api/resources/route.ts',
  ];
  for (const route of apiRoutes) {
    if (route !== 'src/app/api/resources/route.ts') assert.match(read(route), /require(RequestUser|Admin)/);
  }
  assert.match(read('src/utils/vault.ts'), /mergeVaultData/);
  assert.match(read('src/utils/vault.ts'), /canCompleteStage/);
  assert.match(read('src/utils/pacing.ts'), /calculateCompletionDate/);
  assert.match(read('src/app/api/flags/route.ts'), /enforceRateLimit/);
  assert.match(read('src/app/resources/[id]/page.tsx'), /getCachedResource/);
  assert.match(read('src/app/roadmaps/[id]/page.tsx'), /getCachedRoadmap/);
  assert.match(read('src/lib/public-content.ts'), /revalidate: 3600/);
});
