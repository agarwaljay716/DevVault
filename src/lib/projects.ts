import { fetchCatalogEntries, phase2ErrorMessage, requireSupabase } from '@/lib/phase2-data';
import { CatalogEntry, Project, ProjectCardItem, ProjectCategory, ProjectDifficulty, ProjectTechnology } from '@/types/phase2';

export type ProjectSort = 'updated' | 'title' | 'difficulty' | 'newest';

export interface ProjectFilters {
  query?: string;
  category?: string;
  difficulty?: ProjectDifficulty | '';
  technology?: string;
  sort?: ProjectSort;
}

interface ProjectMetadata {
  categories: ProjectCategory[];
  technologies: ProjectTechnology[];
}

export async function getProjectMetadata(): Promise<ProjectMetadata> {
  const client = requireSupabase();
  const [categories, technologies] = await Promise.all([
    client.from('project_categories').select('slug,name,description,sort_order,is_active').eq('is_active', true).order('sort_order'),
    client.from('project_technologies').select('slug,name,sort_order,is_active').eq('is_active', true).order('sort_order'),
  ]);
  if (categories.error) throw categories.error;
  if (technologies.error) throw technologies.error;
  return {
    categories: (categories.data ?? []) as ProjectCategory[],
    technologies: (technologies.data ?? []) as ProjectTechnology[],
  };
}

export async function listProjects(
  filters: ProjectFilters,
  userId: string | null
): Promise<{ projects: ProjectCardItem[]; metadata: ProjectMetadata }> {
  const client = requireSupabase();
  const [metadata, bookmarkResult] = await Promise.all([
    getProjectMetadata(),
    userId
      ? client.from('project_bookmarks').select('project_id').eq('user_id', userId)
      : Promise.resolve({ data: [] as { project_id: string }[] | null, error: null }),
  ]);
  if (bookmarkResult.error) throw bookmarkResult.error;

  let request = client.from('projects').select('*').eq('is_published', true);
  const safeQuery = (filters.query ?? '').replace(/[%_,]/g, ' ').trim().slice(0, 80);
  if (safeQuery) request = request.ilike('title', `%${safeQuery}%`);
  if (filters.category) request = request.eq('category_slug', filters.category);
  if (filters.difficulty) request = request.eq('difficulty', filters.difficulty);
  if (filters.technology) request = request.contains('technology_slugs', [filters.technology]);

  switch (filters.sort) {
    case 'title':
      request = request.order('title', { ascending: true });
      break;
    case 'newest':
      request = request.order('created_at', { ascending: false });
      break;
    case 'difficulty':
      request = request.order('difficulty', { ascending: true }).order('title', { ascending: true });
      break;
    default:
      request = request.order('updated_at', { ascending: false });
  }

  const { data, error } = await request.limit(100);
  if (error) throw new Error(phase2ErrorMessage(error));

  const bookmarkedIds = new Set((bookmarkResult.data ?? []).map((row) => row.project_id));
  const categoryNames = new Map(metadata.categories.map((category) => [category.slug, category.name]));
  const projects: ProjectCardItem[] = ((data ?? []) as Project[]).map((project) => ({
    ...project,
    is_bookmarked: bookmarkedIds.has(project.id),
    category_name: categoryNames.get(project.category_slug) ?? project.category_slug,
  }));
  return { projects, metadata };
}

export interface ProjectDetailResult {
  project: Project;
  relatedResources: CatalogEntry[];
  relatedBooks: CatalogEntry[];
  isBookmarked: boolean;
  categoryName: string;
  technologyNames: Record<string, string>;
}

export async function getProjectDetail(id: string, userId: string | null): Promise<ProjectDetailResult | null> {
  const client = requireSupabase();
  const [projectResult, metadataResult, bookmarkResult] = await Promise.all([
    client.from('projects').select('*').eq('id', id).eq('is_published', true).maybeSingle(),
    getProjectMetadata(),
    userId
      ? client.from('project_bookmarks').select('project_id').eq('user_id', userId).eq('project_id', id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (projectResult.error) throw projectResult.error;
  const project = projectResult.data as Project | null;
  if (!project) return null;
  if (bookmarkResult.error) throw bookmarkResult.error;

  const catalog = await fetchCatalogEntries([...project.related_resource_ids, ...project.related_book_ids]);
  return {
    project,
    relatedResources: project.related_resource_ids.map((itemId) => catalog.get(itemId)).filter((e): e is CatalogEntry => Boolean(e)),
    relatedBooks: project.related_book_ids.map((itemId) => catalog.get(itemId)).filter((e): e is CatalogEntry => Boolean(e)),
    isBookmarked: Boolean(bookmarkResult.data),
    categoryName: metadataResult.categories.find((c) => c.slug === project.category_slug)?.name ?? project.category_slug,
    technologyNames: Object.fromEntries(metadataResult.technologies.map((t) => [t.slug, t.name])),
  };
}

export async function setProjectBookmark(userId: string, projectId: string, bookmarked: boolean): Promise<void> {
  const client = requireSupabase();
  if (bookmarked) {
    const { error } = await client
      .from('project_bookmarks')
      .upsert({ user_id: userId, project_id: projectId }, { onConflict: 'user_id,project_id', ignoreDuplicates: true });
    if (error) throw new Error(phase2ErrorMessage(error));
  } else {
    const { error } = await client
      .from('project_bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('project_id', projectId);
    if (error) throw new Error(phase2ErrorMessage(error));
  }
}

export async function adminProjectRequest(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  accessToken: string,
  payload?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const params = new URLSearchParams();
  if (payload?.entity) params.set('entity', String(payload.entity));
  if (payload?.id) params.set('id', String(payload.id));
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`/api/admin/projects${query}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    ...(payload && method !== 'GET' && method !== 'DELETE' ? { body: JSON.stringify(payload) } : {}),
  });
  const result = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Admin request failed.');
  return result;
}
