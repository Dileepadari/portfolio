/**
 * Every public read the site makes, one hook per table.
 *
 * Each hook holds its own state and caches into `sessionStorage`, so moving
 * between pages does not refetch what was already loaded, and a reload inside
 * the same tab is instant. The cache is per tab and never shared, so a visitor
 * always sees data no older than their session.
 *
 * @module data
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { forgetOwnComment, getVisitorId, rememberOwnComment } from '@/lib/visitor';
import { adminApi } from '@/lib/adminApi';
import { useAdmin } from '@/hooks/useAdmin';
import type { HomeText } from '@/lib/homeContent';

// Types
export interface PersonalHighlight {
  icon: string;
  title: string;
  description: string;
}

export interface PersonalInfo {
  id: string;
  name: string;
  title: string;
  bio: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  linkedin: string;
  github: string;
  medium?: string;
  codeforces?: string;
  instagram?: string;
  youtube?: string;
  twitter?: string;
  avatar_url?: string;
  /** Uploaded resume. Falls back to the PDF bundled in src/assets when unset. */
  resume_url?: string;
  highlights: PersonalHighlight[];
}

export interface Language {
  id: string;
  name: string;
  level: string;
  proficiency: number;
  order_index: number;
}

export interface BlogComment {
  id: string;
  blog_post_id: string;
  parent_comment_id?: string;
  /** Write-only from the browser's point of view: sent on insert so RLS can
   *  scope ownership, never returned by the public read. */
  visitor_id?: string;
  author_name: string;
  /** Write-only, for the same reason: the public read omits it so one
   *  commenter's address is not served to every other reader. */
  author_email?: string;
  content: string;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
  replies?: BlogComment[];
}

export interface BlogLike {
  id: string;
  blog_post_id: string;
  visitor_id: string;
  created_at: string;
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  duration: string;
  gpa?: string;
  location?: string;
  description?: string;
  coursework?: string[];
  order_index: number;
}

export interface Experience {
  id: string;
  title: string;
  company: string;
  duration: string;
  location?: string;
  description?: string[];
  technologies?: string[];
  company_url?: string | null;
  company_logo_url?: string | null;
  order_index: number;
}

/** One entry in the project showcase's feature list. */
export interface ProjectFeature {
  title: string;
  description?: string;
  icon?: string;
}

/** A headline number on the detail page, e.g. `{ label: "Tests", value: "176" }`. */
export interface ProjectMetric {
  label: string;
  value: string;
}

/** One technology, with the part of the system it is responsible for. */
export interface ProjectTech {
  name: string;
  role?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  /** URL segment for the detail page. Unique; backfilled from the title. */
  slug?: string;
  github_url?: string;
  live_url?: string;
  demo_url?: string;
  docs_url?: string;

  /* Imagery. Every `_light` field is optional: when it is missing the dark
     variant is used for both themes, which is right for a screenshot that has
     no theme of its own. */
  image_url?: string;
  image_url_light?: string;
  hero_url?: string;
  hero_url_light?: string;
  images?: string[];
  images_light?: string[];

  /* Showcase, reader-facing. Each is optional and its section is omitted when
     empty rather than rendered blank. */
  tagline?: string;
  overview?: string;
  problem?: string;
  features?: ProjectFeature[];
  metrics?: ProjectMetric[];

  /* Showcase, developer-facing. */
  tech_stack?: ProjectTech[];
  architecture?: string;
  getting_started?: string;
  readme?: string;
  project_role?: string;
  timeline?: string;
  status?: string;

  featured: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
  is_contributed?: boolean;
  stars?: number;
  forks?: number;
  language?: string;
  language_color?: string;
  tags?: string[];
  category?: string;
}

export interface Skill {
  id: string;
  category: string;
  skill_name: string;
  proficiency: number;
  icon_url?: string;
  order_index: number;
}

export interface Achievement {
  id: string;
  title: string;
  description?: string;
  date_achieved?: string;
  certificate_url?: string;
  order_index: number;
}

export interface Course {
  id: string;
  name: string;
  description?: string;
  institution?: string;
  completion_date?: string;
  certificate_url?: string;
  is_favorite: boolean;
  order_index: number;
  created_at?: string;
  updated_at?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  external_link?: string;
  image_url?: string;
  published: boolean;
  tags?: string[];
  order_index: number;
  created_at: string;
  updated_at: string;
}

const memoryCache: Record<string, unknown> = {};

function getCachedData<T>(key: string): T | null {
  if (memoryCache[key] !== undefined) return memoryCache[key] as T;
  try {
    const raw = sessionStorage.getItem(`cache_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      memoryCache[key] = parsed;
      return parsed as T;
    }
  } catch (err) {
    void err;
  }
  return null;
}

function setCachedData(key: string, value: unknown): void {
  memoryCache[key] = value;
  try {
    sessionStorage.setItem(`cache_${key}`, JSON.stringify(value));
  } catch (err) {
    void err;
  }
}

export function clearPortfolioCache(key?: string): void {
  if (key) {
    delete memoryCache[key];
    try {
      sessionStorage.removeItem(`cache_${key}`);
    } catch (err) {
      void err;
    }
  } else {
    Object.keys(memoryCache).forEach((k) => delete memoryCache[k]);
    try {
      sessionStorage.clear();
    } catch (err) {
      void err;
    }
  }
}

export function usePersonalInfo() {
  const [data, setData] = useState<PersonalInfo | null>(() => getCachedData<PersonalInfo>('personal_info'));
  const [loading, setLoading] = useState(() => !getCachedData<PersonalInfo>('personal_info'));
  const [error, setError] = useState<string | null>(null);

  const fetchPersonalInfo = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('personal_info')
        .select('*')
        .maybeSingle();

      if (error) throw error;
      // `highlights` is jsonb, so the generated row type is `Json`. The shape
      // is enforced by the admin form that writes it, not by the database.
      setData(result as unknown as PersonalInfo);
      setCachedData('personal_info', result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<PersonalInfo>('personal_info')) {
      fetchPersonalInfo();
    }
  }, [fetchPersonalInfo]);

  return { data, loading, error, refetch: fetchPersonalInfo };
}

export function useEducation() {
  const [data, setData] = useState<Education[]>(() => getCachedData<Education[]>('education') || []);
  const [loading, setLoading] = useState(() => !getCachedData<Education[]>('education'));
  const [error, setError] = useState<string | null>(null);

  const fetchEducation = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('education')
        .select('*')
        .order('order_index');

      if (error) throw error;
      setData(result || []);
      setCachedData('education', result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<Education[]>('education')) {
      fetchEducation();
    }
  }, [fetchEducation]);

  return { data, loading, error, refetch: fetchEducation };
}

export function useExperience() {
  const [data, setData] = useState<Experience[]>(() => getCachedData<Experience[]>('experience') || []);
  const [loading, setLoading] = useState(() => !getCachedData<Experience[]>('experience'));
  const [error, setError] = useState<string | null>(null);

  const fetchExperience = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('experience')
        .select('*')
        .order('order_index');

      if (error) throw error;
      setData(result || []);
      setCachedData('experience', result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<Experience[]>('experience')) {
      fetchExperience();
    }
  }, [fetchExperience]);

  return { data, loading, error, refetch: fetchExperience };
}

/**
 * Columns the projects list needs.
 *
 * Explicit rather than `*` because the showcase columns added for the detail
 * page include a full README per project. Selecting those on the list page
 * would download every project's long-form prose to render a grid of cards
 * that shows none of it.
 *
 * `UNDEFINED_COLUMN` below is why this is not simply hardcoded: this list names
 * columns that only exist once `20260910000001_project_showcase.sql` has been
 * applied, and a deployment can reach a database that has not had it yet.
 * PostgREST answers the whole query with 42703 in that case, so the list would
 * render empty rather than degrade.
 */
/** PostgREST surfaces Postgres's undefined_column as this code. */
const UNDEFINED_COLUMN = '42703';

const PROJECT_LIST_COLUMNS = [
  'id', 'title', 'description', 'slug', 'tagline',
  'github_url', 'live_url', 'demo_url', 'docs_url',
  'image_url', 'image_url_light',
  'featured', 'order_index', 'created_at', 'updated_at',
  'is_contributed', 'stars', 'forks', 'language', 'language_color',
  'tags', 'category', 'status',
].join(', ');

export function useProjects() {
  const [data, setData] = useState<Project[]>(() => getCachedData<Project[]>('projects') || []);
  const [loading, setLoading] = useState(() => !getCachedData<Project[]>('projects'));
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      // Typed as unknown because the two queries below select different column
      // sets, and PostgREST's generated types resolve the narrower one to an
      // error shape rather than to a row.
      let result: unknown;
      let error: { code?: string; message: string } | null;

      ({ data: result, error } = await supabase
        .from('projects')
        .select(PROJECT_LIST_COLUMNS)
        .order('order_index'));

      // Schema older than the showcase migration: fall back to everything
      // rather than showing the visitor an empty projects page.
      if (error && error.code === UNDEFINED_COLUMN) {
        ({ data: result, error } = await supabase
          .from('projects')
          .select('*')
          .order('order_index'));
      }

      if (error) throw error;
      setData((result as Project[]) || []);
      setCachedData('projects', result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<Project[]>('projects')) {
      fetchProjects();
    }
  }, [fetchProjects]);

  return { data, loading, error, refetch: fetchProjects };
}

/**
 * One project in full, by id.
 *
 * The list query deliberately omits the showcase columns, which means a row
 * from `useProjects()` is a *partial* project. Editing one of those and saving
 * it wrote `images: []` and null over every showcase field, because the form
 * could not tell "absent from this query" from "cleared by the user". So the
 * editor loads the whole row first and edits that.
 */
export function useFullProject(id: string | null | undefined) {
  const [data, setData] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data: row, error: err }) => {
        if (cancelled) return;
        if (err) setError(err.message);
        else setData((row as unknown as Project) ?? null);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { data, loading, error };
}

/**
 * One project in full, for the detail page.
 *
 * Cached per slug so going back to the list and returning is instant, and so a
 * card click that follows a list fetch does not re-download what is already
 * known. `notFound` is separate from `error`: a slug that matches nothing is a
 * 404 to render, not a failure to report.
 */
export function useProject(slug: string | undefined) {
  const cacheKey = `project:${slug}`;
  const [data, setData] = useState<Project | null>(
    () => (slug ? getCachedData<Project>(cacheKey) ?? null : null)
  );
  const [loading, setLoading] = useState(() => !!slug && !getCachedData<Project>(cacheKey));
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    if (!slug) return;
    try {
      setLoading(true);
      setNotFound(false);
      const { data: result, error } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      // Same case as the list: without the showcase migration there is no slug
      // column to filter on. A detail page that cannot exist yet is a 404, not
      // an error banner.
      if (error?.code === UNDEFINED_COLUMN) {
        setNotFound(true);
        setData(null);
        return;
      }
      if (error) throw error;
      if (!result) {
        setNotFound(true);
        setData(null);
        return;
      }
      const project = result as unknown as Project;
      setData(project);
      setCachedData(cacheKey, project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [slug, cacheKey]);

  useEffect(() => {
    if (slug && !getCachedData<Project>(cacheKey)) {
      fetchProject();
    }
  }, [slug, cacheKey, fetchProject]);

  return { data, loading, error, notFound, refetch: fetchProject };
}

export function useSkills() {
  const [data, setData] = useState<Skill[]>(() => getCachedData<Skill[]>('skills') || []);
  const [loading, setLoading] = useState(() => !getCachedData<Skill[]>('skills'));
  const [error, setError] = useState<string | null>(null);

  const fetchSkills = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('skills')
        .select('*')
        .order('order_index');

      if (error) throw error;
      setData(result || []);
      setCachedData('skills', result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<Skill[]>('skills')) {
      fetchSkills();
    }
  }, [fetchSkills]);

  return { data, loading, error, refetch: fetchSkills };
}

export function useAchievements() {
  const [data, setData] = useState<Achievement[]>(() => getCachedData<Achievement[]>('achievements') || []);
  const [loading, setLoading] = useState(() => !getCachedData<Achievement[]>('achievements'));
  const [error, setError] = useState<string | null>(null);

  const fetchAchievements = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('achievements')
        .select('*')
        .order('order_index');

      if (error) throw error;
      setData(result || []);
      setCachedData('achievements', result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getCachedData<Achievement[]>('achievements')) {
      fetchAchievements();
    }
  }, [fetchAchievements]);

  return { data, loading, error, refetch: fetchAchievements };
}

/**
 * Generic read (public, anon key) + write (admin gateway) hook for a simple
 * "list of rows ordered by a column" table - the shape every one of
 * education/experience/skills/achievements/courses/languages shares. New
 * tables should use this instead of hand-copying the fetch/create/update/
 * delete boilerplate above.
 */
/** A table name supabase-js will accept. */
type TableName = keyof Database['portfolio']['Tables'];

function useAdminCrud<T extends { id: string }>(table: TableName, orderBy: string) {
  const [data, setData] = useState<T[]>(() => getCachedData<T[]>(`crud_${table}`) || []);
  const [loading, setLoading] = useState(() => !getCachedData<T[]>(`crud_${table}`));
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      // The table name is a runtime string, so supabase-js resolves the row
      // type to the union of every table it knows. The caller states what it
      // expects via T; there is nothing more precise available here.
      // The table is a parameter, so supabase-js widens the row type to the
      // union of every table. The caller names what it expects through T.
      const { data: result, error } = (await supabase
        .from(table)
        .select('*')
        .order(orderBy)) as { data: unknown; error: { message: string } | null };
      if (error) throw error;
      setData((result || []) as T[]);
      setCachedData(`crud_${table}`, result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [table, orderBy]);

  useEffect(() => {
    if (!getCachedData<T[]>(`crud_${table}`)) {
      refetch();
    }
  }, [refetch, table]);

  const create = async (payload: Omit<T, 'id'>) => {
    await adminApi.insert(table, payload);
    await refetch();
  };
  const update = async (id: string, payload: Partial<T>) => {
    await adminApi.update(table, id, payload);
    await refetch();
  };
  const remove = async (id: string) => {
    await adminApi.remove(table, id);
    await refetch();
  };

  return { data, loading, error, refetch, create, update, remove };
}

export function useLanguages() {
  return useAdminCrud<Language>('languages', 'order_index');
}

export function useBlogPosts() {
  const [data, setData] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAdmin } = useAdmin();

  const fetchBlogPosts = useCallback(async () => {
    try {
      setLoading(true);
      // Public reads only ever see published posts (see RLS policy on
      // blog_posts). Admins need drafts too, so they go through the
      // authenticated admin gateway instead, which bypasses RLS.
      if (isAdmin) {
        setData(await adminApi.select<BlogPost>('blog_posts'));
      } else {
        const { data: result, error } = await supabase
          .from('blog_posts')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setData(result || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchBlogPosts();
  }, [fetchBlogPosts]);

  return { data, loading, error, refetch: fetchBlogPosts };
}

// Blog CRUD operations (admin-only, routed through the admin Edge Function)
export async function addBlogPost(blogPost: Omit<BlogPost, 'id' | 'created_at' | 'updated_at'>) {
  return adminApi.insert<BlogPost>('blog_posts', blogPost);
}

export async function updateBlogPost(id: string, updates: Partial<Omit<BlogPost, 'id' | 'created_at' | 'updated_at'>>) {
  return adminApi.update<BlogPost>('blog_posts', id, updates);
}

export async function deleteBlogPost(id: string) {
  await adminApi.remove('blog_posts', id);
}

export function useCourses() {
  const [data, setData] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .from('courses')
        .select('*')
        .order('order_index', { ascending: true });

      if (error) throw error;
      setData(result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return { data, loading, error, refetch: fetchCourses };
}

// Blog engagement hooks
export function useBlogComments(blogPostId: string) {
  const [data, setData] = useState<BlogComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      // Explicit columns, not `*`. The table also holds `author_email`, which
      // commenters type into the form, and `visitor_id`, which is what the
      // delete policy trusts - `*` published both to every reader of the post.
      const { data: result, error } = await supabase
        .from('blog_comments')
        .select('id, blog_post_id, parent_comment_id, author_name, content, is_approved, created_at, updated_at')
        .eq('blog_post_id', blogPostId)
        .eq('is_approved', true)
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      // Organize comments into threads
      const comments = result || [];
      const threaded = comments.reduce((acc: BlogComment[], comment) => {
        if (!comment.parent_comment_id) {
          acc.push({
            ...comment,
            replies: comments.filter(c => c.parent_comment_id === comment.id)
          });
        }
        return acc;
      }, []);
      
      setData(threaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [blogPostId]);

  useEffect(() => {
    if (blogPostId) {
      fetchComments();
    }
  }, [blogPostId, fetchComments]);

  return { data, loading, error, refetch: fetchComments };
}

export function useBlogLike(blogPostId: string) {
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const visitorId = getVisitorId();

  const checkLikeStatus = useCallback(async () => {
    try {
      // Two counts rather than one list. Selecting `visitor_id` handed every
      // reader the ids of everyone who had liked the post, and the unlike
      // policy trusts exactly that id in the x-visitor-id header.
      const [total, mine] = await Promise.all([
        supabase
          .from('blog_likes')
          .select('id', { count: 'exact', head: true })
          .eq('blog_post_id', blogPostId),
        supabase
          .from('blog_likes')
          .select('id', { count: 'exact', head: true })
          .eq('blog_post_id', blogPostId)
          .eq('visitor_id', visitorId),
      ]);

      setLikeCount(total.count || 0);
      setIsLiked((mine.count || 0) > 0);
    } catch (error) {
      console.error('Error checking like status:', error);
    }
  }, [blogPostId, visitorId]);

  const toggleLike = async () => {
    try {
      setLoading(true);

      if (isLiked) {
        const { error } = await supabase
          .from('blog_likes')
          .delete()
          .eq('blog_post_id', blogPostId)
          .eq('visitor_id', visitorId);

        if (!error) {
          setIsLiked(false);
          setLikeCount(prev => prev - 1);
        }
      } else {
        const { error } = await supabase
          .from('blog_likes')
          .insert({
            blog_post_id: blogPostId,
            visitor_id: visitorId,
          });

        if (!error) {
          setIsLiked(true);
          setLikeCount(prev => prev + 1);
        }
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (blogPostId) {
      checkLikeStatus();
    }
  }, [blogPostId, checkLikeStatus]);

  return { isLiked, likeCount, toggleLike, loading };
}

// Hook to get engagement counts for a blog post
export function useBlogEngagement(blogPostId: string) {
  const [counts, setCounts] = useState({
    likes: 0,
    comments: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchEngagementCounts = useCallback(async () => {
    if (!blogPostId) return;
    
    try {
      setLoading(true);
      
      // Fetch counts in parallel
      const [likesResult, commentsResult] = await Promise.all([
        supabase.from('blog_likes').select('id', { count: 'exact' }).eq('blog_post_id', blogPostId),
        supabase.from('blog_comments').select('id', { count: 'exact' }).eq('blog_post_id', blogPostId).eq('is_approved', true)
      ]);

      setCounts({
        likes: likesResult.count || 0,
        comments: commentsResult.count || 0
      });
    } catch (error) {
      console.error('Error fetching engagement counts:', error);
    } finally {
      setLoading(false);
    }
  }, [blogPostId]);

  useEffect(() => {
    fetchEngagementCounts();
  }, [blogPostId, fetchEngagementCounts]);

  return { counts, loading, refetch: fetchEngagementCounts };
}

// CRUD operations for engagement
export const addBlogComment = async (commentData: Omit<BlogComment, 'id' | 'created_at' | 'updated_at'>) => {
  const { data, error } = await supabase
    .from('blog_comments')
    // BlogComment carries `replies`, which the app assembles client-side and
    // the table does not have. Insert only the columns that exist.
    .insert(commentData as Database['portfolio']['Tables']['blog_comments']['Insert'])
    .select('id')
    .single();

  if (error) throw error;
  // The insert is the only moment this browser is certain the comment is its
  // own, and the public read no longer returns `visitor_id` to tell it later.
  if (data?.id) rememberOwnComment(data.id);
  return data;
};

/** Deletes a comment the caller owns (RLS checks the x-visitor-id header
 *  matches the comment's visitor_id) - will fail for comments belonging to
 *  someone else. */
export const deleteBlogComment = async (commentId: string) => {
  const { error } = await supabase
    .from('blog_comments')
    .delete()
    .eq('id', commentId);

  if (error) throw error;
  forgetOwnComment(commentId);
};

/** Admin moderation: deletes any comment regardless of ownership, via the
 *  service-role admin gateway (bypasses RLS). */
export const adminDeleteBlogComment = async (commentId: string) => {
  await adminApi.remove('blog_comments', commentId);
};

// Site-wide settings (footer text, auth page copy, admin quick links) - a
// small public-readable key/value table, replacing what used to be hardcoded
// strings scattered across Layout.tsx, Auth.tsx, and Navigation.tsx.
export interface AdminQuickLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  footer_text?: string;
  footer_github_url?: string;
  auth_title?: string;
  auth_description?: string;
  admin_quick_links?: AdminQuickLink[];
  /** The home page's own lines; see lib/homeContent. */
  home?: Partial<HomeText>;
}

const SITE_SETTINGS_DEFAULTS: SiteSettings = {
  footer_text: 'Dileepadari',
  footer_github_url: 'https://github.com/dileepadari/portfolio',
  auth_title: 'Admin Sign In',
  auth_description: "This is Dileep Adari's portfolio. Only authorized users can access admin features.",
  admin_quick_links: [],
};

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(SITE_SETTINGS_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const loaded = useRef(false);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('site_settings').select('key, value');
      if (error) throw error;
      const merged = { ...SITE_SETTINGS_DEFAULTS };
      for (const row of data || []) {
        (merged as Record<string, unknown>)[row.key] = row.value;
      }
      setSettings(merged);
      loaded.current = true;
    } catch (err) {
      // The defaults stand in, so the page still has a footer to show.
      console.error('Site settings did not load:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = async <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    // Saving on top of the stand-in defaults would wipe the real settings.
    if (!loaded.current) throw new Error('Your settings have not loaded, so nothing was saved. Reload the page and try again.');
    // Two arguments, not three: the gateway's /settings route keys on `key`
    // itself, so the id column the old table-generic upsert took is gone.
    await adminApi.upsert('site_settings', { key, value });
    await fetchSettings();
  };

  return { settings, loading, updateSetting, refetch: fetchSettings };
}

