import fs from 'node:fs';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const languageOptions = [
  'JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift',
  'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure',
  'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig',
  'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell', 'DevOps', 'AI / ML',
  'UI / CSS', 'Multi-Language',
];
const typeStub = { LANGUAGE_OPTIONS: languageOptions };
const typeMap = {
  roadmap: 'ROADMAP',
  'course-docs': 'DOC',
  handbook: 'DOC',
  'github-repo': 'REPO',
  'dev-tool': 'TOOL',
  dsa: 'DOC',
};
const difficultyMap = {
  Beginner: 'BEGINNER',
  Intermediate: 'INTERMEDIATE',
  Advanced: 'ADVANCED',
};

function loadTsModule(relativePath, stubs = {}) {
  const source = fs.readFileSync(new URL(relativePath, root), 'utf8');
  const javascript = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  });
  const outputModule = { exports: {} };
  new Function('exports', 'require', 'module', javascript)(
    outputModule.exports,
    (id) => {
      for (const [key, value] of Object.entries(stubs)) {
        if (id.includes(key)) return value;
      }
      throw new Error(`Unexpected import ${id} in ${relativePath}`);
    },
    outputModule
  );
  return outputModule.exports;
}

export function loadCatalogData() {
  const books = [
    ...loadTsModule('src/data/freePdfBooks.ts', { devvault: typeStub }).FREE_PDF_BOOKS,
    ...loadTsModule('src/data/openPdfBooks.ts', { devvault: typeStub }).OPEN_PDF_BOOKS,
  ];
  const resources = loadTsModule('src/data/resources.ts', {
    devvault: typeStub,
    freePdfBooks: { FREE_PDF_BOOKS: books },
    openPdfBooks: { OPEN_PDF_BOOKS: books.filter((book) => book.id.startsWith('open-pdf-')) },
  }).INITIAL_RESOURCES;
  const roadmaps = loadTsModule('src/data/roadmaps.ts', { devvault: typeStub }).ROADMAPS;
  return { resources, books, roadmaps };
}

export function normalizeUrl(value) {
  return String(value ?? '').trim().replace(/\/+$/, '').toLowerCase();
}

export function inferResourceType(resource, bookIds) {
  if (bookIds.has(resource.id)) return 'BOOK';
  return typeMap[resource.category] ?? 'DOC';
}

export function inferDifficulty(level) {
  return difficultyMap[level] ?? null;
}

export function inferFormat(resource, type) {
  const label = String(resource.format ?? '').toLowerCase();
  if (type === 'BOOK' || label.includes('pdf')) return 'PDF';
  if (label.includes('youtube') || label.includes('video')) return 'VIDEO';
  if ([
    'interactive', 'playground', 'practice', 'visualizer',
    'web editor', 'visual', ' lab', 'sandbox',
  ].some((word) => label.includes(word))) return 'INTERACTIVE';
  return 'WEB';
}

export function parseHours(value) {
  const match = String(value ?? '').match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function buildPhase1Catalog(data = loadCatalogData()) {
  const bookIds = new Set(data.books.map((book) => book.id));
  const seen = new Map();
  const resources = [];
  const aliases = [];

  for (const resource of data.resources) {
    const type = inferResourceType(resource, bookIds);
    const normalizedUrl = normalizeUrl(resource.url);
    const key = `${type}::${normalizedUrl}`;
    const existingId = seen.get(key);
    if (existingId) {
      aliases.push({ aliasId: resource.id, resourceId: existingId, normalizedUrl });
      continue;
    }
    seen.set(key, resource.id);
    resources.push({
      ...resource,
      type,
      difficulty: inferDifficulty(resource.level),
      formatType: inferFormat(resource, type),
      normalizedUrl,
    });
  }

  return { ...data, resources, aliases, resourceIdByUrl: seen };
}

export function buildRoadmapSeedData(catalog = buildPhase1Catalog()) {
  const resourceIdByUrl = new Map();
  for (const resource of catalog.resources) {
    resourceIdByUrl.set(normalizeUrl(resource.url), resource.id);
  }

  const roadmaps = catalog.roadmaps.map((roadmap, roadmapIndex) => ({
    id: roadmap.id,
    name: roadmap.name,
    tagline: roadmap.tagline,
    levelRange: roadmap.levelRange,
    totalHours: parseHours(roadmap.totalHours),
    totalHoursLabel: roadmap.totalHours,
    badgeColor: roadmap.badgeColor,
    gradientClass: roadmap.gradientClass,
    sortOrder: roadmapIndex + 1,
    stages: roadmap.stages.map((stage) => ({
      id: stage.id,
      stepNumber: stage.stepNumber,
      title: stage.title,
      summary: stage.summary,
      estimatedHours: parseHours(stage.estimatedHours),
      estimatedHoursLabel: stage.estimatedHours,
      topics: stage.topics ?? [],
      resources: (stage.recommendedResources ?? []).map((recommended, index) => ({
        title: recommended.title,
        type: recommended.type ?? '',
        url: recommended.url,
        sortOrder: index + 1,
        resourceId: resourceIdByUrl.get(normalizeUrl(recommended.url)) ?? null,
      })),
    })),
  }));

  return roadmaps;
}

export function sqlText(value) {
  return `'${String(value ?? '').replaceAll("'", "''")}'`;
}

export function sqlNullableText(value) {
  return value == null ? 'null' : sqlText(value);
}

export function sqlArray(values = []) {
  return values.length
    ? `array[${values.map(sqlText).join(', ')}]::text[]`
    : "array[]::text[]";
}

export function sqlNumber(value) {
  return value == null || Number.isNaN(Number(value)) ? 'null' : String(Number(value));
}
