import fs from 'node:fs';
import {
  buildRoadmapSeedData,
  sqlArray,
  sqlNullableText,
  sqlNumber,
  sqlText,
} from './catalog-data.mjs';

const roadmaps = buildRoadmapSeedData();
const roadmapRows = roadmaps.map((roadmap) => `(${[
  sqlText(roadmap.id),
  sqlText(roadmap.name),
  sqlText(roadmap.tagline),
  sqlText(roadmap.levelRange),
  sqlNumber(roadmap.totalHours),
  sqlText(roadmap.totalHoursLabel),
  sqlText(roadmap.badgeColor),
  sqlText(roadmap.gradientClass),
  roadmap.sortOrder,
].join(', ')})`);

const stageRows = roadmaps.flatMap((roadmap) => roadmap.stages.map((stage) => `(${[
  sqlText(stage.id),
  sqlText(roadmap.id),
  stage.stepNumber,
  sqlText(stage.title),
  sqlText(stage.summary),
  sqlNumber(stage.estimatedHours),
  sqlText(stage.estimatedHoursLabel),
  sqlArray(stage.topics),
].join(', ')})`));

const resourceRows = roadmaps.flatMap((roadmap) => roadmap.stages.flatMap((stage) =>
  stage.resources.map((resource) => `(${[
    sqlText(stage.id),
    sqlNullableText(resource.resourceId),
    sqlText(resource.title),
    sqlText(resource.type),
    sqlText(resource.url),
    resource.sortOrder,
  ].join(', ')})`)
));

const stageCount = roadmaps.reduce((count, roadmap) => count + roadmap.stages.length, 0);
const resourceCount = resourceRows.length;
const matchedCount = roadmaps
  .flatMap((roadmap) => roadmap.stages.flatMap((stage) => stage.resources))
  .filter((resource) => resource.resourceId !== null).length;
const sql = `-- Generated from src/data/roadmaps.ts. Re-run with: node scripts/generate-roadmap-seed.mjs
-- ${roadmaps.length} roadmaps, ${stageCount} stages, ${resourceCount} recommended links (${matchedCount} matched to catalog).
insert into public.roadmaps (
  id, name, tagline, level_range, total_hours, total_hours_label,
  badge_color, gradient_class, sort_order
)
values
${roadmapRows.join(',\n')}
on conflict (id) do nothing;

insert into public.roadmap_stages (
  id, roadmap_id, step_number, title, summary,
  estimated_hours, estimated_hours_label, topics
)
values
${stageRows.join(',\n')}
on conflict (id) do nothing;

insert into public.roadmap_stage_resources (
  stage_id, resource_id, title, type, url, sort_order
)
values
${resourceRows.join(',\n')}
on conflict (stage_id, url) do nothing;
`;
fs.writeFileSync(new URL('../supabase/roadmaps_seed.sql', import.meta.url), sql);
console.log(
  `Generated roadmap seed SQL for ${roadmaps.length} roadmaps, ${stageCount} stages, ${resourceCount} links (${matchedCount} matched).`
);
