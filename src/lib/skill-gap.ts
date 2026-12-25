export type SkillGapInput = {
  targetRole: string;
  currentSkills: string[];
  level?: string;
};

export type SkillGapResult = {
  targetRole: string;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedNextSkills: string[];
  roadmap: string[];
  disclaimer: string;
};

type RoleDef = { label: string; skills: string[]; roadmap: string[] };

export const ROLE_DEFS: RoleDef[] = [
  { label: 'Frontend Developer', skills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Git', 'Accessibility', 'Testing', 'Performance'], roadmap: ['Master HTML/CSS/JS fundamentals', 'Build React + TypeScript projects', 'Learn testing and accessibility', 'Practice performance and deployment'] },
  { label: 'Backend Developer', skills: ['JavaScript', 'Node.js', 'SQL', 'APIs', 'Authentication', 'Databases', 'Git', 'Testing', 'Caching'], roadmap: ['Learn HTTP/API fundamentals', 'Build Node.js APIs with auth', 'Master SQL and data modeling', 'Add testing, caching, and deployment'] },
  { label: 'Full-Stack Developer', skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'SQL', 'APIs', 'Git', 'Deployment'], roadmap: ['Build frontend foundations', 'Create a full-stack CRUD app', 'Add auth and database design', 'Deploy and monitor'] },
  { label: 'Data Analyst', skills: ['Excel', 'SQL', 'Python', 'Statistics', 'Data Visualization', 'Pandas', 'Communication'], roadmap: ['Learn SQL and spreadsheets', 'Use Python/Pandas for analysis', 'Build dashboards and visualizations', 'Practice real datasets and storytelling'] },
  { label: 'DevOps Engineer', skills: ['Linux', 'Networking', 'Git', 'Docker', 'CI/CD', 'Cloud', 'Monitoring', 'Scripting'], roadmap: ['Linux and networking basics', 'Containerize apps with Docker', 'Build CI/CD pipelines', 'Learn cloud deployment and monitoring'] },
  { label: 'Mobile Developer', skills: ['JavaScript', 'React Native', 'UI Design', 'APIs', 'State Management', 'Testing', 'App Release'], roadmap: ['Learn mobile UI patterns', 'Build React Native apps', 'Integrate APIs and state', 'Test and ship to stores'] },
];

function norm(s: string) { return s.trim().toLowerCase(); }

export function analyzeSkillGap(input: SkillGapInput): SkillGapResult {
  const role = ROLE_DEFS.find((r) => norm(r.label) === norm(input.targetRole)) ?? ROLE_DEFS[0];
  const current = new Set(input.currentSkills.map(norm).filter(Boolean));
  const matchedSkills = role.skills.filter((s) => current.has(norm(s)));
  const missingSkills = role.skills.filter((s) => !current.has(norm(s)));
  return {
    targetRole: role.label,
    matchedSkills,
    missingSkills,
    recommendedNextSkills: missingSkills.slice(0, 5),
    roadmap: role.roadmap,
    disclaimer: 'This is guidance based on common role expectations. Real job requirements vary by company and project.',
  };
}
