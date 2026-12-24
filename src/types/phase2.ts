import { BookReadingStatus, PublicUser } from '@/types/devvault';

export type CollectionItemType = 'RESOURCE' | 'BOOK';
export type RecentViewType = 'RESOURCE' | 'BOOK' | 'PROJECT';
export type ProjectDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface CatalogEntry {
  id: string;
  title: string;
  subtitle: string;
  type: 'REPO' | 'BOOK' | 'ROADMAP' | 'TOOL' | 'DOC';
  category: string;
  url: string | null;
  badge: string;
  metric: string;
}

export interface CollectionRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface CollectionItemRow {
  collection_id: string;
  item_type: CollectionItemType;
  item_id: string;
  created_at: string;
}

export interface CollectionSummary extends CollectionRow {
  item_count: number;
}

export interface CollectionItemEntry extends CollectionItemRow {
  entry: CatalogEntry | null;
}

export interface CollectionDetail extends CollectionSummary {
  items: CollectionItemEntry[];
}

export interface RecentViewRow {
  item_type: RecentViewType;
  item_id: string;
  viewed_at: string;
}

export interface RecentViewEntry extends RecentViewRow {
  title: string;
  subtitle: string;
  href: string;
}

export interface ProjectCategory {
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProjectTechnology {
  slug: string;
  name: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProjectMetadata {
  categories: ProjectCategory[];
  technologies: ProjectTechnology[];
}

export interface ProjectStep {
  title: string;
  description?: string;
  topics?: string[];
}

export interface ProjectMilestone {
  title: string;
  outcome?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  problem_statement: string;
  objectives: string[];
  difficulty: ProjectDifficulty;
  category_slug: string;
  required_skills: string[];
  technology_slugs: string[];
  prerequisites: string[];
  core_features: string[];
  advanced_features: string[];
  implementation_steps: ProjectStep[];
  milestones: ProjectMilestone[];
  learning_outcomes: string[];
  related_resource_ids: string[];
  related_book_ids: string[];
  github_url: string | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCardItem extends Project {
  is_bookmarked: boolean;
  category_name?: string;
}

export interface RoadmapProgressSummary {
  id: string;
  name: string;
  tagline: string;
  completedTopics: number;
  totalTopics: number;
  completedStages: number;
  totalStages: number;
  completionPercent: number;
  remainingTopics: number;
  nextStageId: string | null;
  nextStageTitle: string | null;
}

export interface DashboardStats {
  bookmarks: number;
  savedBooks: number;
  activeRoadmaps: number;
  completedTopics: number;
  collections: number;
  savedProjects: number;
}

export interface DashboardData {
  stats: DashboardStats;
  roadmapProgress: RoadmapProgressSummary[];
  savedResources: CatalogEntry[];
  savedBooks: CatalogEntry[];
  bookStatuses: Record<string, BookReadingStatus>;
  recentViews: RecentViewEntry[];
  collections: CollectionSummary[];
  savedProjects: ProjectCardItem[];
}

export interface Phase2Session {
  user: PublicUser;
  accessToken: string;
}
