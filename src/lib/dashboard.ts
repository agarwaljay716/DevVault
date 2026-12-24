import { ROADMAPS } from '@/data/roadmaps';
import { fetchCatalogEntries, requireSupabase } from '@/lib/phase2-data';
import { BookReadingStatus } from '@/types/devvault';
import {
  CatalogEntry,
  CollectionItemRow,
  CollectionRow,
  CollectionSummary,
  DashboardData,
  ProjectCardItem,
  RecentViewEntry,
  RecentViewRow,
  RoadmapProgressSummary,
} from '@/types/phase2';

interface SavedResourceRow {
  resource_id: string;
}

interface BookProgressRow {
  book_id: string;
  status: BookReadingStatus;
}

interface StageProgressRow {
  stage_id: string;
  is_completed: boolean;
}

interface TopicProgressRow {
  stage_id: string;
  topic: string;
}

interface ProjectBookmarkRow {
  project_id: string;
  created_at: string;
}

export async function loadDashboardData(userId: string): Promise<DashboardData> {
  const client = requireSupabase();
  const [savedResult, bookProgressResult, stageProgressResult, topicProgressResult, collectionsResult, bookmarksResult, recentViewsResult] =
    await Promise.all([
      client.from('saved_resources').select('resource_id').eq('user_id', userId),
      client.from('user_book_progress').select('book_id,status').eq('user_id', userId),
      client.from('roadmap_progress').select('stage_id,is_completed').eq('user_id', userId),
      client.from('user_roadmap_topic_progress').select('stage_id,topic').eq('user_id', userId),
      client
        .from('collections')
        .select('id,user_id,name,description,created_at,updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false }),
      client.from('project_bookmarks').select('project_id,created_at').eq('user_id', userId),
      client
        .from('user_recent_views')
        .select('item_type,item_id,viewed_at')
        .eq('user_id', userId)
        .order('viewed_at', { ascending: false })
        .limit(12),
    ]);

  for (const result of [
    savedResult,
    bookProgressResult,
    stageProgressResult,
    topicProgressResult,
    collectionsResult,
    bookmarksResult,
    recentViewsResult,
  ]) {
    if (result.error) throw result.error;
  }

  const savedIds = [...new Set(((savedResult.data ?? []) as SavedResourceRow[]).map((row) => row.resource_id))];
  const bookStatuses: Record<string, BookReadingStatus> = Object.fromEntries(
    ((bookProgressResult.data ?? []) as BookProgressRow[]).map((row) => [row.book_id, row.status])
  );
  const completedStageIds = new Set(
    ((stageProgressResult.data ?? []) as StageProgressRow[])
      .filter((row) => row.is_completed)
      .map((row) => row.stage_id)
  );
  const topicsByStage = new Map<string, Set<string>>();
  for (const row of (topicProgressResult.data ?? []) as TopicProgressRow[]) {
    if (!topicsByStage.has(row.stage_id)) topicsByStage.set(row.stage_id, new Set());
    topicsByStage.get(row.stage_id)!.add(row.topic);
  }

  const collectionRows = (collectionsResult.data ?? []) as CollectionRow[];
  const bookmarkRows = (bookmarksResult.data ?? []) as ProjectBookmarkRow[];
  const recentRows = (recentViewsResult.data ?? []) as RecentViewRow[];

  const [collectionItemsResult, savedProjectsResult, recentProjectsResult, categoriesResult] = await Promise.all([
    collectionRows.length
      ? client.from('collection_items').select('collection_id').in('collection_id', collectionRows.map((c) => c.id))
      : Promise.resolve({ data: [] as CollectionItemRow[] | null, error: null }),
    bookmarkRows.length
      ? client
          .from('projects')
          .select('*')
          .in('id', bookmarkRows.map((b) => b.project_id))
          .eq('is_published', true)
      : Promise.resolve({ data: null, error: null }),
    recentRows.filter((r) => r.item_type === 'PROJECT').length
      ? client
          .from('projects')
          .select('id,title,short_description')
          .in(
            'id',
            recentRows.filter((r) => r.item_type === 'PROJECT').map((r) => r.item_id)
          )
          .eq('is_published', true)
      : Promise.resolve({ data: [] as { id: string; title: string; short_description: string }[] | null, error: null }),
    client.from('project_categories').select('slug,name').eq('is_active', true),
  ]);

  for (const result of [collectionItemsResult, savedProjectsResult, recentProjectsResult, categoriesResult]) {
    if (result.error) throw result.error;
  }

  const countByCollection = new Map<string, number>();
  for (const item of (collectionItemsResult.data ?? []) as CollectionItemRow[]) {
    countByCollection.set(item.collection_id, (countByCollection.get(item.collection_id) ?? 0) + 1);
  }
  const collections: CollectionSummary[] = collectionRows.map((row) => ({
    ...row,
    item_count: countByCollection.get(row.id) ?? 0,
  }));

  const categoryNames = new Map(
    ((categoriesResult.data ?? []) as { slug: string; name: string }[]).map((c) => [c.slug, c.name])
  );
  const savedProjects: ProjectCardItem[] = ((savedProjectsResult.data ?? []) as ProjectCardItem[])
    .map((project) => ({
      ...project,
      is_bookmarked: true,
      category_name: categoryNames.get(project.category_slug),
    }))
    .sort((a, b) => {
      const aTime = bookmarkRows.find((r) => r.project_id === a.id)?.created_at ?? '';
      const bTime = bookmarkRows.find((r) => r.project_id === b.id)?.created_at ?? '';
      return bTime.localeCompare(aTime);
    });

  const catalogIds = [
    ...savedIds,
    ...recentRows.filter((r) => r.item_type !== 'PROJECT').map((r) => r.item_id),
    ...Object.keys(bookStatuses),
  ];
  const catalog = await fetchCatalogEntries(catalogIds);

  const savedResources: CatalogEntry[] = [];
  const savedBooks: CatalogEntry[] = [];
  for (const id of savedIds) {
    const entry = catalog.get(id);
    if (!entry) continue;
    if (entry.type === 'BOOK') savedBooks.push(entry);
    else savedResources.push(entry);
  }
  // Books with an explicit reading status are also part of the learner's library.
  for (const [bookId, status] of Object.entries(bookStatuses)) {
    if (status === 'NOT_STARTED') continue;
    const entry = catalog.get(bookId);
    if (entry && entry.type === 'BOOK' && !savedBooks.some((saved) => saved.id === bookId)) {
      savedBooks.push(entry);
    }
  }

  const roadmapProgress: RoadmapProgressSummary[] = [];
  let completedTopicsTotal = 0;
  for (const roadmap of ROADMAPS) {
    let totalTopics = 0;
    let effectiveCompleted = 0;
    let completedStages = 0;
    let nextStage: { id: string; title: string } | null = null;

    for (const stage of roadmap.stages) {
      const done = topicsByStage.get(stage.id) ?? new Set<string>();
      const stageDone = completedStageIds.has(stage.id) || stage.topics.every((topic) => done.has(topic));
      if (stageDone) completedStages += 1;
      else if (!nextStage) nextStage = { id: stage.id, title: stage.title };
      const stageCompletedTopics = stage.topics.filter((topic) => stageDone || done.has(topic)).length;
      totalTopics += stage.topics.length;
      effectiveCompleted += stageCompletedTopics;
    }

    completedTopicsTotal += effectiveCompleted;
    const completionPercent = totalTopics > 0 ? Math.round((effectiveCompleted / totalTopics) * 100) : 0;
    roadmapProgress.push({
      id: roadmap.id,
      name: roadmap.name,
      tagline: roadmap.tagline,
      completedTopics: effectiveCompleted,
      totalTopics,
      completedStages,
      totalStages: roadmap.stages.length,
      completionPercent,
      remainingTopics: totalTopics - effectiveCompleted,
      nextStageId: nextStage ? (nextStage as { id: string }).id : null,
      nextStageTitle: nextStage ? (nextStage as { title: string }).title : null,
    });
  }
  roadmapProgress.sort((a, b) => b.completionPercent - a.completionPercent);

  const projectTitles = new Map(
    ((recentProjectsResult.data ?? []) as { id: string; title: string; short_description: string }[]).map((p) => [
      p.id,
      p,
    ])
  );
  const recentViews: RecentViewEntry[] = [];
  for (const row of recentRows) {
    if (row.item_type === 'PROJECT') {
      const project = projectTitles.get(row.item_id);
      if (!project) continue;
      recentViews.push({
        ...row,
        title: project.title,
        subtitle: project.short_description,
        href: `/projects/${encodeURIComponent(row.item_id)}`,
      });
    } else {
      const entry = catalog.get(row.item_id);
      if (!entry) continue;
      recentViews.push({
        ...row,
        title: entry.title,
        subtitle: entry.subtitle || entry.badge,
        href: `/resources/${encodeURIComponent(entry.id)}#top`,
      });
    }
  }

  return {
    stats: {
      bookmarks: savedResources.length,
      savedBooks: savedBooks.length,
      activeRoadmaps: roadmapProgress.filter((r) => r.completionPercent > 0).length,
      completedTopics: completedTopicsTotal,
      collections: collections.length,
      savedProjects: savedProjects.length,
    },
    roadmapProgress,
    savedResources,
    savedBooks,
    bookStatuses,
    recentViews,
    collections,
    savedProjects,
  };
}
