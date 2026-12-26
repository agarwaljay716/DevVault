export type ResourceCategory =
  | 'roadmap'
  | 'course-docs'
  | 'handbook'
  | 'github-repo'
  | 'dev-tool'
  | 'dsa'
  | 'ai-ml'
  | 'web-dev'
  | 'iot-embedded';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ToastItem {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'info' | 'success' | 'warning';
}

export const LANGUAGE_OPTIONS = [
  'JavaScript / TS',
  'Python',
  'C',
  'C++',
  'C#',
  'Java',
  'PHP',
  'Ruby',
  'Swift',
  'Kotlin',
  'Dart',
  'Go',
  'Rust',
  'Scala',
  'Elixir',
  'Haskell',
  'Clojure',
  'Erlang',
  'OCaml',
  'F#',
  'Julia',
  'R',
  'MATLAB',
  'Lua',
  'Perl',
  'Zig',
  'Fortran',
  'Solidity',
  'Groovy',
  'SQL',
  'Bash / Shell',
  'DevOps',
  'AI / ML',
  'UI / CSS',
  'Multi-Language',
] as const;

export type LanguageFilter = 'All' | (typeof LANGUAGE_OPTIONS)[number];

export type LevelFilter =
  | 'All Levels'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Not sure yet';

export type SortOption = 'popular' | 'az' | 'newest';
export type BookReadingStatus = 'NOT_STARTED' | 'CURRENTLY_READING' | 'COMPLETED';

export interface DevResource {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ResourceCategory;
  language: Exclude<LanguageFilter, 'All'>;
  /** Languages this resource can be used with when it is language agnostic. */
  languages?: Exclude<LanguageFilter, 'All'>[];
  level: LevelFilter;
  format: string;
  url: string;
  badge: string;
  metric: string;
  tags: string[];
  highlights: string[];
  featured?: boolean;
  isCustom?: boolean;
  accentBg: string;
  accentText: string;
  author?: string;
  stars?: number;
  lastUpdated?: string;
  publisher?: string;
  license?: string;
  fileSize?: string;
  coverImageUrl?: string;
  downloadable?: boolean;
  tableOfContents?: string[];
}

export interface RoadmapStage {
  id: string;
  stepNumber: number;
  title: string;
  summary: string;
  estimatedHours: string;
  topics: string[];
  recommendedResources: {
    title: string;
    type: string;
    url: string;
  }[];
}

export interface LanguageRoadmap {
  id: string;
  name: string;
  tagline: string;
  levelRange: string;
  totalHours: string;
  badgeColor: string;
  gradientClass: string;
  stages: RoadmapStage[];
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  focusRole: string;
  avatarColor: string;
  avatarUrl?: string;
  googleLinked: boolean;
  skillLevel: SkillLevel;
  createdAt: string;
}

export interface UserVaultData {
  savedIds: string[];
  completedStages: string[];
  activityLog: Record<string, number>;
}

