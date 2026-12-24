'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { phase2ErrorMessage } from '@/lib/phase2-data';
import { adminProjectRequest } from '@/lib/projects';
import { ToastItem } from '@/types/devvault';
import { Project, ProjectCategory, ProjectDifficulty, ProjectTechnology } from '@/types/phase2';

type AdminTab = 'projects' | 'categories' | 'technologies';

interface AdminPanelProps {
  accessToken: string;
  metadata: { categories: ProjectCategory[]; technologies: ProjectTechnology[] };
  onChanged: () => void;
  notify: (title: string, subtitle?: string, tone?: ToastItem['tone']) => void;
}

interface ProjectFormState {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  problem_statement: string;
  difficulty: ProjectDifficulty;
  category_slug: string;
  technology_slugs: string;
  required_skills: string;
  prerequisites: string;
  core_features: string;
  advanced_features: string;
  learning_outcomes: string;
  implementation_steps: string;
  milestones: string;
  related_resource_ids: string;
  related_book_ids: string;
  github_url: string;
  is_published: boolean;
}

const emptyProjectForm = (categorySlug: string): ProjectFormState => ({
  id: '',
  title: '',
  slug: '',
  short_description: '',
  problem_statement: '',
  difficulty: 'BEGINNER',
  category_slug: categorySlug,
  technology_slugs: '',
  required_skills: '',
  prerequisites: '',
  core_features: '',
  advanced_features: '',
  learning_outcomes: '',
  implementation_steps: '[]',
  milestones: '[]',
  related_resource_ids: '',
  related_book_ids: '',
  github_url: '',
  is_published: true,
});

function csv(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function projectToForm(project: Project): ProjectFormState {
  return {
    id: project.id,
    title: project.title,
    slug: project.slug,
    short_description: project.short_description,
    problem_statement: project.problem_statement,
    difficulty: project.difficulty,
    category_slug: project.category_slug,
    technology_slugs: project.technology_slugs.join(', '),
    required_skills: project.required_skills.join(', '),
    prerequisites: project.prerequisites.join(', '),
    core_features: project.core_features.join(', '),
    advanced_features: project.advanced_features.join(', '),
    learning_outcomes: project.learning_outcomes.join(', '),
    implementation_steps: JSON.stringify(project.implementation_steps, null, 2),
    milestones: JSON.stringify(project.milestones, null, 2),
    related_resource_ids: project.related_resource_ids.join(', '),
    related_book_ids: project.related_book_ids.join(', '),
    github_url: project.github_url ?? '',
    is_published: project.is_published,
  };
}

function formToPayload(form: ProjectFormState): Record<string, unknown> | null {
  let steps: unknown;
  let milestones: unknown;
  try { steps = JSON.parse(form.implementation_steps || '[]'); } catch { return null; }
  try { milestones = JSON.parse(form.milestones || '[]'); } catch { return null; }
  if (!Array.isArray(steps) || !Array.isArray(milestones)) return null;
  return {
    ...(form.id ? { id: form.id.trim() } : {}),
    title: form.title,
    slug: form.slug.trim().toLowerCase(),
    short_description: form.short_description,
    problem_statement: form.problem_statement,
    difficulty: form.difficulty,
    category_slug: form.category_slug,
    technology_slugs: csv(form.technology_slugs),
    required_skills: csv(form.required_skills),
    prerequisites: csv(form.prerequisites),
    core_features: csv(form.core_features),
    advanced_features: csv(form.advanced_features),
    learning_outcomes: csv(form.learning_outcomes),
    implementation_steps: steps,
    milestones,
    related_resource_ids: csv(form.related_resource_ids),
    related_book_ids: csv(form.related_book_ids),
    github_url: form.github_url.trim() || null,
    is_published: form.is_published,
  };
}

const inputClass = 'mt-1 h-10 w-full rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm text-[#0F1115] outline-none focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]';
const labelClass = 'block text-[11px] font-bold uppercase tracking-[0.1em] text-[#4B5563] dark:text-[#9CA3AF]';

export function ProjectsAdminPanel({ accessToken, metadata, onChanged, notify }: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('projects');
  const [items, setItems] = useState<Project[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>(metadata.categories);
  const [technologies, setTechnologies] = useState<ProjectTechnology[]>(metadata.technologies);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState<ProjectFormState | null>(null);
  const [categoryForm, setCategoryForm] = useState({ slug: '', name: '', description: '', sort_order: 0, is_active: true });
  const [technologyForm, setTechnologyForm] = useState({ slug: '', name: '', sort_order: 0, is_active: true });

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [projectResponse, categoryResponse, technologyResponse] = await Promise.all([
        adminProjectRequest('GET', accessToken, { entity: 'project' }),
        adminProjectRequest('GET', accessToken, { entity: 'category' }),
        adminProjectRequest('GET', accessToken, { entity: 'technology' }),
      ]);
      setItems((projectResponse.items ?? []) as Project[]);
      setCategories((categoryResponse.items ?? []) as ProjectCategory[]);
      setTechnologies((technologyResponse.items ?? []) as ProjectTechnology[]);
    } catch (err) {
      setError(phase2ErrorMessage(err));
    }
  }, [accessToken]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveProject = async (event: FormEvent) => {
    event.preventDefault();
    if (!formState) return;
    const payload = formToPayload(formState);
    if (!payload) { setError('Implementation steps and milestones must be valid JSON arrays.'); return; }
    setSaving(true);
    setError(null);
    try {
      await adminProjectRequest(formState.id ? 'PATCH' : 'POST', accessToken, payload);
      setFormState(null);
      notify(formState.id ? 'Project updated' : 'Project created', formState.title);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(phase2ErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (project: Project) => {
    setError(null);
    try {
      await adminProjectRequest('PATCH', accessToken, { id: project.id, is_published: !project.is_published });
      notify(!project.is_published ? 'Project published' : 'Project unpublished', project.title, 'info');
      await loadAll();
      onChanged();
    } catch (err) {
      setError(phase2ErrorMessage(err));
    }
  };

  const handleDelete = async (entity: 'project' | 'category' | 'technology', id: string) => {
    if (!window.confirm(`Delete this ${entity}? This cannot be undone.`)) return;
    setError(null);
    try {
      await adminProjectRequest('DELETE', accessToken, { entity, id });
      notify(`${entity[0].toUpperCase()}${entity.slice(1)} deleted`, undefined, 'info');
      await loadAll();
      onChanged();
    } catch (err) {
      setError(phase2ErrorMessage(err));
    }
  };

  const handleSaveMetadata = async (entity: 'category' | 'technology') => {
    setSaving(true);
    setError(null);
    try {
      const form = entity === 'category' ? categoryForm : technologyForm;
      const editing = entity === 'category'
        ? categories.some((item) => item.slug === categoryForm.slug)
        : technologies.some((item) => item.slug === technologyForm.slug);
      const payload = { entity, ...form, ...(editing ? { id: form.slug } : {}) };
      await adminProjectRequest(editing ? 'PATCH' : 'POST', accessToken, payload);
      if (entity === 'category') setCategoryForm({ slug: '', name: '', description: '', sort_order: 0, is_active: true });
      else setTechnologyForm({ slug: '', name: '', sort_order: 0, is_active: true });
      notify(`${entity === 'category' ? 'Category' : 'Technology'} saved`);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(phase2ErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[24px] border border-[#D1D5DB] bg-white p-5 dark:border-[#343B45] dark:bg-[#171A1F] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0F1115] dark:text-[#F3F4F6]" />
          <h2 className="font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Project Hub management</h2>
          <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">(Admin only)</span>
        </div>
        <div className="inline-flex rounded-full border border-[#D1D5DB] p-1 dark:border-[#343B45]">
          {(['projects', 'categories', 'technologies'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                tab === item ? 'bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'text-[#4B5563] dark:text-[#9CA3AF]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-[#D1D5DB] bg-[#F3F4F6] px-3 py-2 text-xs text-[#0F1115] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6]">{error}</p>}

      {tab === 'projects' && (
        <div className="mt-5 space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setFormState(emptyProjectForm(categories[0]?.slug ?? 'web-development'))}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
            >
              <Plus className="h-3.5 w-3.5" /> New project
            </button>
          </div>

          {formState && (
            <form onSubmit={(event) => void handleSaveProject(event)} className="space-y-4 rounded-2xl border border-[#D1D5DB] bg-[#FAFBFC] p-5 dark:border-[#343B45] dark:bg-[#1A1E24]">
              <h3 className="font-display text-base font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
                {formState.id ? `Edit ${formState.title}` : 'Create project'}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className={labelClass}>Title</label><input required className={inputClass} value={formState.title} onChange={(e) => setFormState({ ...formState, title: e.target.value })} /></div>
                <div><label className={labelClass}>Slug</label><input required className={inputClass} value={formState.slug} onChange={(e) => setFormState({ ...formState, slug: e.target.value })} placeholder="my-project" /></div>
                <div className="sm:col-span-2"><label className={labelClass}>Short description</label><input required className={inputClass} value={formState.short_description} onChange={(e) => setFormState({ ...formState, short_description: e.target.value })} /></div>
                <div className="sm:col-span-2"><label className={labelClass}>Problem statement</label><textarea rows={2} className={`${inputClass} h-auto py-2`} value={formState.problem_statement} onChange={(e) => setFormState({ ...formState, problem_statement: e.target.value })} /></div>
                <div>
                  <label className={labelClass}>Category</label>
                  <select className={inputClass} value={formState.category_slug} onChange={(e) => setFormState({ ...formState, category_slug: e.target.value })}>
                    {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Difficulty</label>
                  <select className={inputClass} value={formState.difficulty} onChange={(e) => setFormState({ ...formState, difficulty: e.target.value as ProjectDifficulty })}>
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
                <div><label className={labelClass}>Technologies (comma-separated slugs)</label><input className={inputClass} value={formState.technology_slugs} onChange={(e) => setFormState({ ...formState, technology_slugs: e.target.value })} /></div>
                <div><label className={labelClass}>Required skills</label><input className={inputClass} value={formState.required_skills} onChange={(e) => setFormState({ ...formState, required_skills: e.target.value })} /></div>
                <div><label className={labelClass}>Prerequisites</label><input className={inputClass} value={formState.prerequisites} onChange={(e) => setFormState({ ...formState, prerequisites: e.target.value })} /></div>
                <div><label className={labelClass}>Core features</label><input className={inputClass} value={formState.core_features} onChange={(e) => setFormState({ ...formState, core_features: e.target.value })} /></div>
                <div><label className={labelClass}>Advanced features</label><input className={inputClass} value={formState.advanced_features} onChange={(e) => setFormState({ ...formState, advanced_features: e.target.value })} /></div>
                <div><label className={labelClass}>Learning outcomes</label><input className={inputClass} value={formState.learning_outcomes} onChange={(e) => setFormState({ ...formState, learning_outcomes: e.target.value })} /></div>
                <div><label className={labelClass}>Related resource IDs</label><input className={inputClass} value={formState.related_resource_ids} onChange={(e) => setFormState({ ...formState, related_resource_ids: e.target.value })} /></div>
                <div><label className={labelClass}>Related book IDs</label><input className={inputClass} value={formState.related_book_ids} onChange={(e) => setFormState({ ...formState, related_book_ids: e.target.value })} /></div>
                <div><label className={labelClass}>Verified GitHub URL (optional)</label><input className={inputClass} value={formState.github_url} onChange={(e) => setFormState({ ...formState, github_url: e.target.value })} placeholder="https://github.com/owner/repo" /></div>
                <div><label className={labelClass}>Implementation steps (JSON array)</label><textarea rows={3} className={`${inputClass} h-auto py-2 font-mono text-xs`} value={formState.implementation_steps} onChange={(e) => setFormState({ ...formState, implementation_steps: e.target.value })} /></div>
                <div><label className={labelClass}>Milestones (JSON array)</label><textarea rows={3} className={`${inputClass} h-auto py-2 font-mono text-xs`} value={formState.milestones} onChange={(e) => setFormState({ ...formState, milestones: e.target.value })} /></div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
                <input type="checkbox" checked={formState.is_published} onChange={(e) => setFormState({ ...formState, is_published: e.target.checked })} />
                Published
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setFormState(null)} className="h-9 rounded-full border border-[#D1D5DB] px-4 text-xs font-semibold text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">Cancel</button>
                <button type="submit" disabled={saving} className="h-9 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
                  {saving ? 'Saving…' : 'Save project'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {items.map((project) => (
              <div key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5DAE0]/80 bg-[#FAFBFC] px-4 py-3 dark:border-[#2A2F36] dark:bg-[#1A1E24]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{project.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                    {project.category_slug} · {project.difficulty.toLowerCase()} · {project.is_published ? 'Published' : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void handleTogglePublish(project)} className="rounded-full border border-[#D1D5DB] px-3 py-1.5 text-[11px] font-semibold text-[#0F1115] dark:border-[#343B45] dark:text-[#F3F4F6]">
                    {project.is_published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button type="button" onClick={() => setFormState(projectToForm(project))} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]" aria-label={`Edit ${project.title}`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => void handleDelete('project', project.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]" aria-label={`Delete ${project.title}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="mt-5 space-y-5">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#D1D5DB] bg-[#FAFBFC] p-4 dark:border-[#343B45] dark:bg-[#1A1E24]">
            <div className="w-40"><label className={labelClass}>Slug</label><input className={inputClass} value={categoryForm.slug} onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })} placeholder="web-development" /></div>
            <div className="w-48"><label className={labelClass}>Name</label><input className={inputClass} value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} placeholder="Web Development" /></div>
            <div className="min-w-[180px] flex-1"><label className={labelClass}>Description</label><input className={inputClass} value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></div>
            <div className="w-24"><label className={labelClass}>Order</label><input type="number" className={inputClass} value={categoryForm.sort_order} onChange={(e) => setCategoryForm({ ...categoryForm, sort_order: Number(e.target.value) })} /></div>
            <label className="inline-flex items-center gap-2 pb-2 text-xs font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
              <input type="checkbox" checked={categoryForm.is_active} onChange={(e) => setCategoryForm({ ...categoryForm, is_active: e.target.checked })} /> Active
            </label>
            <button type="button" disabled={saving} onClick={() => void handleSaveMetadata('category')} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
              <Plus className="h-3.5 w-3.5" /> Save category
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((category) => (
              <div key={category.slug} className="flex items-center justify-between gap-2 rounded-xl border border-[#D5DAE0]/80 bg-[#FAFBFC] px-3.5 py-2.5 dark:border-[#2A2F36] dark:bg-[#1A1E24]">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{category.name} {!category.is_active && '(inactive)'}</p>
                  <p className="truncate text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{category.slug} · {category.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button type="button" onClick={() => setCategoryForm({ slug: category.slug, name: category.name, description: category.description, sort_order: category.sort_order, is_active: category.is_active })} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]" aria-label={`Edit ${category.name}`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => void handleDelete('category', category.slug)} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]" aria-label={`Delete ${category.name}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'technologies' && (
        <div className="mt-5 space-y-5">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#D1D5DB] bg-[#FAFBFC] p-4 dark:border-[#343B45] dark:bg-[#1A1E24]">
            <div className="w-44"><label className={labelClass}>Slug</label><input className={inputClass} value={technologyForm.slug} onChange={(e) => setTechnologyForm({ ...technologyForm, slug: e.target.value })} placeholder="typescript" /></div>
            <div className="w-44"><label className={labelClass}>Name</label><input className={inputClass} value={technologyForm.name} onChange={(e) => setTechnologyForm({ ...technologyForm, name: e.target.value })} placeholder="TypeScript" /></div>
            <div className="w-24"><label className={labelClass}>Order</label><input type="number" className={inputClass} value={technologyForm.sort_order} onChange={(e) => setTechnologyForm({ ...technologyForm, sort_order: Number(e.target.value) })} /></div>
            <label className="inline-flex items-center gap-2 pb-2 text-xs font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
              <input type="checkbox" checked={technologyForm.is_active} onChange={(e) => setTechnologyForm({ ...technologyForm, is_active: e.target.checked })} /> Active
            </label>
            <button type="button" disabled={saving} onClick={() => void handleSaveMetadata('technology')} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115]">
              <Plus className="h-3.5 w-3.5" /> Save technology
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <div key={technology.slug} className="inline-flex items-center gap-2 rounded-full border border-[#D5DAE0] bg-[#FAFBFC] px-3 py-1.5 text-xs font-semibold text-[#0F1115] dark:border-[#343B45] dark:bg-[#1A1E24] dark:text-[#F3F4F6]">
                <button type="button" onClick={() => setTechnologyForm({ slug: technology.slug, name: technology.name, sort_order: technology.sort_order, is_active: technology.is_active })}>
                  {technology.name}{!technology.is_active && ' (inactive)'}
                </button>
                <button type="button" onClick={() => void handleDelete('technology', technology.slug)} className="text-[#4B5563] hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:text-white" aria-label={`Delete ${technology.name}`}>
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}



