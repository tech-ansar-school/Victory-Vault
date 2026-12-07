import { useSyncExternalStore } from "react";
import { supabase, assertAuthenticatedSession, createIsolatedClient } from "./supabase";

export const DIVISIONS = [
  "Pre-KG",
  "Jr KG",
  "Sr KG",
  "Class I",
  "Class II",
  "Class III",
  "Class IV",
  "Class V",
  "Class VI",
  "Class VII",
  "Class VIII",
  "Class IX",
  "Class X",
  "Class XI",
  "Class XII",
] as const;
export type Division = (typeof DIVISIONS)[number];

export type AwardName = {
  id: string;
  name: string;
  description: string;
  color?: string;
  subcategories: string[];
  hasSections: boolean;
};
export type Student = {
  id: string;
  name: string;
  division: Division;
  section: string;
  photoUrl?: string;
};
export type Award = {
  id: string;
  awardNameId: string;
  prize: string;
  recipientName: string;
  division: Division;
  section?: string;
  studentId?: string;
  date: string;
  citation?: string;
  photoUrl: string;
  subcategory?: string;
  sectionLabel?: string;
};
export type Star = {
  id: string;
  division: Division;
  section?: string;
  studentId?: string;
  month: string;
  studentName: string;
  citation?: string;
  photoUrl: string;
};
export type PaperStatus = "pending" | "approved" | "rejected";
export type Paper = {
  id: string;
  title: string;
  author: string;
  authorEmail?: string;
  subject: string;
  date: string;
  abstract: string;
  status: PaperStatus;
  fileUrl?: string;
  coverUrl?: string;
};

export type CustomUser = {
  id: string;
  email: string;
  role: string;
  password?: string;
  adminPermissionOnly: boolean;
};
export type ActionLog = {
  id: string;
  actorEmail: string;
  actionType: string;
  entityType: string;
  details: string;
  createdAt: string;
};

type State = {
  awardNames: AwardName[];
  students: Student[];
  awards: Award[];
  stars: Star[];
  papers: Paper[];
  user: CustomUser | null;
  adminUsers: CustomUser[];
  actionLogs: ActionLog[];
  loading: boolean;
};

const CACHE_KEY = "victory_store_v7"; // bumped to clear stale cache and ensure fresh data
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes - revalidate in background if older

function readCache(): Omit<State, "loading" | "user"> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (!data) return null;
    return { ts, ...data };
  } catch {
    return null;
  }
}

function writeCache(data: Omit<State, "loading" | "user">) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

function getCacheAge(): number {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return Infinity;
    const { ts } = JSON.parse(raw);
    return Date.now() - (ts || 0);
  } catch {
    return Infinity;
  }
}

// Boot state: load from cache immediately so the first render is instant (0ms)
function buildInitialState(): State {
  const base: State = {
    awardNames: [],
    students: [],
    awards: [],
    stars: [],
    papers: [],
    user: null,
    adminUsers: [],
    actionLogs: [],
    loading: true,
  };
  if (typeof window === "undefined") return base;
  const cached = readCache();
  if (cached) {
    const hasData =
      ((cached as any).awards?.length ?? 0) > 0 ||
      ((cached as any).awardNames?.length ?? 0) > 0 ||
      ((cached as any).stars?.length ?? 0) > 0;
    return {
      ...base,
      awardNames: (cached as any).awardNames ?? [],
      students: (cached as any).students ?? [],
      awards: (cached as any).awards ?? [],
      stars: (cached as any).stars ?? [],
      papers: (cached as any).papers ?? [],
      adminUsers: (cached as any).adminUsers ?? [],
      actionLogs: (cached as any).actionLogs ?? [],
      // If we have cached data, display it immediately with zero skeleton delay!
      loading: !hasData,
    };
  }
  return base;
}

const initialState: State = buildInitialState();
let state: State = initialState;
const listeners = new Set<() => void>();
const isBrowser = typeof window !== "undefined";

// Initialize Supabase Auth Session listener
if (isBrowser) {
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session?.user) {
      const u = session.user;
      const role = u.user_metadata?.role || u.app_metadata?.role || "admin";
      const adminPermissionOnly = !!(
        u.user_metadata?.admin_permission_only || u.app_metadata?.admin_permission_only
      );
      state = {
        ...state,
        user: { id: u.id, email: u.email || "", role, adminPermissionOnly },
      };
      emit();
      fetchAll(true); // Re-fetch authenticated datasets
    }
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      const u = session.user;
      const role = u.user_metadata?.role || u.app_metadata?.role || "admin";
      const adminPermissionOnly = !!(
        u.user_metadata?.admin_permission_only || u.app_metadata?.admin_permission_only
      );
      state = {
        ...state,
        user: { id: u.id, email: u.email || "", role, adminPermissionOnly },
      };
      emit();
      fetchAll(true);
    } else {
      state = {
        ...state,
        user: null,
      };
      emit();
    }
  });
}

function parseMonthText(monthStr: string) {
  try {
    const parts = (monthStr || "").trim().split(/\s+/);
    if (parts.length >= 2) {
      const month = parts[0];
      const year = parts[1];
      const m = new Date(Date.parse(`${month} 1, 2012`)).getMonth() + 1;
      const mm = m < 10 ? `0${m}` : m;
      return `${year}-${mm}-01`;
    }
    return monthStr;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatMonthText(dateStr: string) {
  if (!dateStr) return "";
  const str = String(dateStr).trim();
  // If already "Month Year" format e.g. "April 2026", return directly
  if (/^[A-Za-z]+ \d{4}$/.test(str)) return str;

  // Handle YYYY-MM-DD or YYYY-MM
  const parts = str.split("-");
  if (parts.length >= 2) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (!isNaN(y) && !isNaN(m) && m >= 1 && m <= 12) {
      const d = new Date(y, m - 1, 1);
      return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    }
  }

  const d = new Date(str);
  if (isNaN(d.getTime())) return str;
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function cleanPhotoUrl(url?: string, name?: string): string {
  if (!url) return "";
  if (url.includes("i.pravatar.cc")) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "Student")}&background=0a192f&color=ffffff&size=512&font-size=0.33`;
  }
  return url;
}

// Mappers
function mapAwn(d: any): AwardName {
  return {
    id: d.id,
    name: d.name,
    description: d.description,
    color: d.color,
    subcategories: d.subcategories || [],
    hasSections: d.has_sections || false,
  };
}
function mapStu(d: any): Student {
  return {
    id: d.id,
    name: d.name,
    division: d.division,
    section: d.section || "",
    photoUrl: cleanPhotoUrl(d.photo_url, d.name),
  };
}
function mapAwd(d: any): Award {
  return {
    id: d.id,
    awardNameId: d.award_name_id || "",
    prize: d.prize,
    recipientName: d.recipient_name,
    division: d.division,
    section: d.section || "",
    studentId: d.student_id,
    date: d.award_date,
    citation: d.citation,
    photoUrl: cleanPhotoUrl(d.photo_url, d.recipient_name),
    subcategory: d.subcategory || "",
    sectionLabel: d.section_label || "",
  };
}
function mapStr(d: any): Star {
  return {
    id: d.id,
    division: d.division || "",
    section: d.section || "",
    studentId: d.student_id,
    month: formatMonthText(d.month),
    studentName: d.student_name || "",
    citation: d.citation || "",
    photoUrl: cleanPhotoUrl(d.photo_url, d.student_name),
  };
}
function mapPpr(d: any): Paper {
  return {
    id: d.id,
    title: d.title,
    author: d.author_name,
    authorEmail: d.author_email,
    subject: d.subject,
    date: d.paper_date,
    abstract: d.abstract,
    status: d.status,
    fileUrl: d.file_url,
    coverUrl: cleanPhotoUrl(d.cover_url, d.title),
  };
}
function mapUser(d: any): CustomUser {
  return {
    id: d.id,
    email: d.email,
    role: d.role || "admin",
    adminPermissionOnly: d.admin_permission_only || false,
  };
}
function mapLog(d: any): ActionLog {
  return {
    id: d.id,
    actorEmail: d.actor_email || "system",
    actionType: d.action_type || "",
    entityType: d.entity_type || "",
    details: d.details || "",
    createdAt: d.created_at || "",
  };
}

async function safeFetch(promise: any, fallback?: () => any) {
  try {
    const res = await promise;
    if (res.error) {
      console.warn("Supabase query error:", res.error);
      if (fallback) {
        try {
          const fbRes = await fallback();
          if (!fbRes.error && fbRes.data) return fbRes.data;
        } catch {}
      }
      return [];
    }
    return res.data || [];
  } catch (err) {
    console.warn("Supabase query failed:", err);
    if (fallback) {
      try {
        const fbRes = await fallback();
        if (!fbRes.error && fbRes.data) return fbRes.data;
      } catch {}
    }
    return [];
  }
}

let fetching = false;
let lastFetchTime = 0;
const REVALIDATE_INTERVAL_MS = 60 * 1000; // 1-minute background revalidation throttle

async function fetchAll(force = false) {
  if (fetching || !isBrowser) return;
  const now = Date.now();
  if (!force && now - lastFetchTime < REVALIDATE_INTERVAL_MS) {
    return;
  }
  fetching = true;

  // Only show skeleton if we have no cached data at all
  const hasData = state.awards.length > 0 || state.stars.length > 0 || state.awardNames.length > 0;
  if (!hasData) {
    state = { ...state, loading: true };
    emit();
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const isAuth = !!session?.user;

    const queries: Promise<any>[] = [
      safeFetch(supabase.from("award_names").select("*").order("name")),
      safeFetch(supabase.from("students").select("*").order("name")),
      safeFetch(supabase.from("awards").select("*").order("created_at", { ascending: false }), () =>
        supabase.from("awards").select("*"),
      ),
      safeFetch(
        supabase.from("stars_of_month").select("*").order("created_at", { ascending: false }),
        () => supabase.from("stars_of_month").select("*"),
      ),
      safeFetch(
        supabase.from("research_papers").select("*").order("created_at", { ascending: false }),
        () => supabase.from("research_papers").select("*"),
      ),
    ];

    if (isAuth) {
      queries.push(
        safeFetch(supabase.from("admin_users").select("*").order("email")),
        safeFetch(
          supabase.from("action_logs").select("*").order("created_at", { ascending: false }),
          () => supabase.from("action_logs").select("*"),
        ),
      );
    }

    const results = await Promise.all(queries);
    const [awnsData, stusData, awdsData, strsData, pprsData] = results;
    const adminUsersData = isAuth ? results[5] : [];
    const actionLogsData = isAuth ? results[6] : [];

    const fresh = {
      awardNames: (awnsData || []).map(mapAwn),
      students: (stusData || []).map(mapStu),
      awards: (awdsData || []).map(mapAwd),
      stars: (strsData || []).map(mapStr),
      papers: (pprsData || []).map(mapPpr),
      adminUsers: isAuth ? (adminUsersData || []).map(mapUser) : state.adminUsers,
      actionLogs: isAuth ? (actionLogsData || []).map(mapLog) : state.actionLogs,
    };

    lastFetchTime = Date.now();
    writeCache(fresh);

    // Role comes from admin_users (server-controlled), never from editable auth metadata.
    let user = state.user;
    if (isAuth && user) {
      const row = fresh.adminUsers.find((u: CustomUser) => u.id === user!.id);
      user = row
        ? { ...user, role: row.role, adminPermissionOnly: row.adminPermissionOnly }
        : { ...user, role: "none" };
    }

    state = { ...state, ...fresh, user, loading: false };
    emit();
  } catch (e) {
    console.error("Failed to fetch from Supabase", e);
    state = { ...state, loading: false };
    emit();
  } finally {
    fetching = false;
  }
}

function emit() {
  for (const l of listeners) l();
}

// After any mutation, write the updated state back to cache so the next visit is still fast
function syncCache() {
  writeCache({
    awardNames: state.awardNames,
    students: state.students,
    awards: state.awards,
    stars: state.stars,
    papers: state.papers,
    adminUsers: state.adminUsers,
    actionLogs: state.actionLogs,
  });
}

// Action logging utility
export async function logAction(actionType: string, entityType: string, details: string) {
  if (typeof window === "undefined") return;
  try {
    await assertAuthenticatedSession();
    const currentUser = state.user || { email: "admin" };
    const actorEmail = currentUser.email;
    const { data } = await supabase
      .from("action_logs")
      .insert({
        actor_email: actorEmail,
        action_type: actionType,
        entity_type: entityType,
        details: details,
      })
      .select()
      .single();
    if (data) {
      state = { ...state, actionLogs: [mapLog(data), ...state.actionLogs] };
      emit();
      syncCache();
    }
  } catch (e) {
    // Unauthenticated log action silently suppressed
  }
}

function subscribe(l: () => void) {
  // Kick off background fetch on first subscriber.
  // If cache is stale or missing, revalidate in the background.
  fetchAll();
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(initialState),
  );
}
export function useIsLoading(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.loading,
    () => initialState.loading,
  );
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
export const SUBJECTS = [
  "Mathematics",
  "Science",
  "Humanities",
  "Wellbeing",
  "Arts",
  "Languages",
] as const;
export const AWARD_SECTIONS = [
  "Sprouts",
  "LP",
  "Primary",
  "Middle",
  "Secondary",
  "Senior Secondary",
] as const;
export type AwardSection = (typeof AWARD_SECTIONS)[number];
export const PRIZES = [
  "1st Prize",
  "2nd Prize",
  "3rd Prize",
  "Gold Medal",
  "Silver Medal",
  "Bronze Medal",
  "Special Mention",
  "Honourable Mention",
] as const;

export const PRIZE_POINTS: Record<string, number> = {
  "1st Prize": 100,
  "Gold Medal": 100,
  "2nd Prize": 75,
  "Silver Medal": 75,
  "3rd Prize": 50,
  "Bronze Medal": 50,
  "Special Mention": 25,
  "Honourable Mention": 25,
};

export const awardNameActions = {
  create: async (input: Omit<AwardName, "id">) => {
    await assertAuthenticatedSession();
    const { data, error } = await supabase
      .from("award_names")
      .insert({
        name: input.name,
        description: input.description,
        color: input.color,
        subcategories: input.subcategories || [],
        has_sections: input.hasSections || false,
      })
      .select()
      .single();
    if (error) console.error("Error creating award name:", error);
    if (data) {
      const awn = mapAwn(data);
      state = {
        ...state,
        awardNames: [...state.awardNames, awn].sort((a, b) => a.name.localeCompare(b.name)),
      };
      emit();
      syncCache();
      logAction("create", "award_name", `Created Award Name: ${awn.name}`);
      return awn;
    }
  },
  update: async (id: string, patch: Partial<Omit<AwardName, "id">>) => {
    await assertAuthenticatedSession();
    const dbPatch: any = {};
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.description !== undefined) dbPatch.description = patch.description;
    if (patch.color !== undefined) dbPatch.color = patch.color;
    if (patch.subcategories !== undefined) dbPatch.subcategories = patch.subcategories;
    if (patch.hasSections !== undefined) dbPatch.has_sections = patch.hasSections;
    const { data } = await supabase
      .from("award_names")
      .update(dbPatch)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      const awn = mapAwn(data);
      state = {
        ...state,
        awardNames: state.awardNames
          .map((c) => (c.id === id ? awn : c))
          .sort((a, b) => a.name.localeCompare(b.name)),
      };
      emit();
      syncCache();
      logAction("update", "award_name", `Updated Award Name: ${awn.name}`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.awardNames.find((c) => c.id === id);
    await supabase.from("award_names").delete().eq("id", id);
    state = { ...state, awardNames: state.awardNames.filter((c) => c.id !== id) };
    emit();
    syncCache();
    if (target) logAction("delete", "award_name", `Deleted Award Name: ${target.name}`);
  },
  delete: async (id: string) => {
    return awardNameActions.remove(id);
  },
};

export const studentActions = {
  create: async (input: Omit<Student, "id">) => {
    await assertAuthenticatedSession();
    const { data, error } = await supabase
      .from("students")
      .insert({
        name: input.name,
        division: input.division,
        section: input.section,
        photo_url: input.photoUrl,
      })
      .select()
      .single();
    if (error) console.error("Error creating student:", error);
    if (data) {
      const s = mapStu(data);
      state = {
        ...state,
        students: [...state.students, s].sort((a, b) => a.name.localeCompare(b.name)),
      };
      emit();
      syncCache();
      logAction("create", "student", `Created Student: ${s.name} (${s.division} ${s.section})`);
      return s;
    }
  },
  update: async (id: string, patch: Partial<Omit<Student, "id">>) => {
    await assertAuthenticatedSession();
    const dbPatch: any = {};
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.division !== undefined) dbPatch.division = patch.division;
    if (patch.section !== undefined) dbPatch.section = patch.section;
    if (patch.photoUrl !== undefined) dbPatch.photo_url = patch.photoUrl;

    const { data, error } = await supabase
      .from("students")
      .update(dbPatch)
      .eq("id", id)
      .select()
      .single();
    if (error) console.error("Error updating student:", error);
    if (data) {
      const s = mapStu(data);
      state = { ...state, students: state.students.map((c) => (c.id === id ? s : c)) };
      emit();
      syncCache();
      logAction("update", "student", `Updated Student: ${s.name}`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.students.find((s) => s.id === id);
    await supabase.from("students").delete().eq("id", id);
    state = { ...state, students: state.students.filter((c) => c.id !== id) };
    emit();
    syncCache();
    if (target) logAction("delete", "student", `Deleted Student: ${target.name}`);
  },
  delete: async (id: string) => {
    return studentActions.remove(id);
  },
};

export const awardActions = {
  create: async (input: Omit<Award, "id">) => {
    await assertAuthenticatedSession();
    const { data } = await supabase
      .from("awards")
      .insert({
        award_name_id: input.awardNameId || null,
        prize: input.prize,
        recipient_name: input.recipientName,
        division: input.division,
        section: input.section,
        student_id: input.studentId || null,
        award_date: input.date,
        citation: input.citation,
        photo_url: input.photoUrl,
        subcategory: input.subcategory || null,
        section_label: input.sectionLabel || null,
      })
      .select()
      .single();
    if (data) {
      const a = mapAwd(data);
      state = { ...state, awards: [a, ...state.awards] };
      emit();
      syncCache();
      logAction("create", "award", `Created Award: ${a.recipientName} (${a.prize})`);
    }
  },
  update: async (id: string, patch: Partial<Omit<Award, "id">>) => {
    await assertAuthenticatedSession();
    const payload: any = {};
    if (patch.awardNameId !== undefined) payload.award_name_id = patch.awardNameId || null;
    if (patch.prize !== undefined) payload.prize = patch.prize;
    if (patch.recipientName !== undefined) payload.recipient_name = patch.recipientName;
    if (patch.division !== undefined) payload.division = patch.division;
    if (patch.section !== undefined) payload.section = patch.section;
    if (patch.studentId !== undefined) payload.student_id = patch.studentId || null;
    if (patch.date !== undefined) payload.award_date = patch.date;
    if (patch.citation !== undefined) payload.citation = patch.citation;
    if (patch.photoUrl !== undefined) payload.photo_url = patch.photoUrl;
    if (patch.subcategory !== undefined) payload.subcategory = patch.subcategory || null;
    if (patch.sectionLabel !== undefined) payload.section_label = patch.sectionLabel || null;

    const { data } = await supabase.from("awards").update(payload).eq("id", id).select().single();
    if (data) {
      const a = mapAwd(data);
      state = { ...state, awards: state.awards.map((x) => (x.id === id ? a : x)) };
      emit();
      syncCache();
      logAction("update", "award", `Updated Award: ${a.recipientName} (${a.prize})`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.awards.find((a) => a.id === id);
    await supabase.from("awards").delete().eq("id", id);
    state = { ...state, awards: state.awards.filter((a) => a.id !== id) };
    emit();
    syncCache();
    if (target) logAction("delete", "award", `Deleted Award for: ${target.recipientName}`);
  },
  delete: async (id: string) => {
    return awardActions.remove(id);
  },
};

export const starActions = {
  create: async (input: Omit<Star, "id">) => {
    await assertAuthenticatedSession();
    const { data } = await supabase
      .from("stars_of_month")
      .insert({
        division: input.division,
        section: input.section,
        student_id: input.studentId || null,
        month: parseMonthText(input.month),
        student_name: input.studentName,
        citation: input.citation,
        photo_url: input.photoUrl,
      })
      .select()
      .single();
    if (data) {
      const s = mapStr(data);
      state = { ...state, stars: [s, ...state.stars] };
      emit();
      syncCache();
      logAction("create", "star", `Created Star: ${s.studentName} for ${s.month}`);
    }
  },
  update: async (id: string, patch: Partial<Omit<Star, "id">>) => {
    await assertAuthenticatedSession();
    const payload: any = {};
    if (patch.division !== undefined) payload.division = patch.division;
    if (patch.section !== undefined) payload.section = patch.section;
    if (patch.studentId !== undefined) payload.student_id = patch.studentId || null;
    if (patch.month !== undefined) payload.month = parseMonthText(patch.month);
    if (patch.studentName !== undefined) payload.student_name = patch.studentName;
    if (patch.citation !== undefined) payload.citation = patch.citation;
    if (patch.photoUrl !== undefined) payload.photo_url = patch.photoUrl;

    const { data } = await supabase
      .from("stars_of_month")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      const s = mapStr(data);
      state = { ...state, stars: state.stars.map((x) => (x.id === id ? s : x)) };
      emit();
      syncCache();
      logAction("update", "star", `Updated Star: ${s.studentName} for ${s.month}`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.stars.find((s) => s.id === id);
    await supabase.from("stars_of_month").delete().eq("id", id);
    state = { ...state, stars: state.stars.filter((s) => s.id !== id) };
    emit();
    syncCache();
    if (target) logAction("delete", "star", `Deleted Star for: ${target.studentName}`);
  },
  delete: async (id: string) => {
    return starActions.remove(id);
  },
};

export const paperActions = {
  create: async (input: Omit<Paper, "id">) => {
    const { data } = await supabase
      .from("research_papers")
      .insert({
        title: input.title,
        author_name: input.author,
        author_email: input.authorEmail,
        subject: input.subject,
        paper_date: input.date,
        abstract: input.abstract,
        status: input.status,
        file_url: input.fileUrl,
        cover_url: input.coverUrl,
      })
      .select()
      .single();
    if (data) {
      const p = mapPpr(data);
      state = { ...state, papers: [p, ...state.papers] };
      emit();
      syncCache();
      logAction("create", "paper", `Created Research Paper: ${p.title}`);
    }
  },
  update: async (id: string, patch: Partial<Omit<Paper, "id">>) => {
    await assertAuthenticatedSession();
    const payload: any = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.author !== undefined) payload.author_name = patch.author;
    if (patch.authorEmail !== undefined) payload.author_email = patch.authorEmail;
    if (patch.subject !== undefined) payload.subject = patch.subject;
    if (patch.date !== undefined) payload.paper_date = patch.date;
    if (patch.abstract !== undefined) payload.abstract = patch.abstract;
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.fileUrl !== undefined) payload.file_url = patch.fileUrl;
    if (patch.coverUrl !== undefined) payload.cover_url = patch.coverUrl;

    const { data } = await supabase
      .from("research_papers")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      const p = mapPpr(data);
      state = { ...state, papers: state.papers.map((x) => (x.id === id ? p : x)) };
      emit();
      syncCache();
      logAction("update", "paper", `Updated Research Paper: ${p.title} (Status: ${p.status})`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.papers.find((p) => p.id === id);
    await supabase.from("research_papers").delete().eq("id", id);
    state = { ...state, papers: state.papers.filter((p) => p.id !== id) };
    emit();
    syncCache();
    if (target) logAction("delete", "paper", `Deleted Research Paper: ${target.title}`);
  },
  delete: async (id: string) => {
    return paperActions.remove(id);
  },
};

export const adminUserActions = {
  create: async (input: Omit<CustomUser, "id"> & { password?: string }) => {
    await assertAuthenticatedSession();
    const email = input.email.trim().toLowerCase();
    if (!input.password || input.password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    // 1. Register the person in admin_users first; the database trigger links
    //    the new login to this row and takes the role from here.
    const { error: rowError } = await supabase
      .from("admin_users")
      .upsert(
        { email, role: input.role, admin_permission_only: input.adminPermissionOnly ?? false },
        { onConflict: "email" },
      );
    if (rowError) throw new Error(`Could not save user: ${rowError.message}`);

    // 2. Create the login on an isolated client so the current admin stays signed in.
    const { error: authError } = await createIsolatedClient().auth.signUp({
      email,
      password: input.password,
    });
    if (authError) {
      await supabase.from("admin_users").delete().eq("email", email);
      throw new Error(`Could not create login: ${authError.message}`);
    }

    const { data } = await supabase.from("admin_users").select().eq("email", email).single();
    const u: CustomUser = data
      ? mapUser(data)
      : {
          id: email,
          email,
          role: input.role,
          adminPermissionOnly: input.adminPermissionOnly ?? false,
        };

    state = {
      ...state,
      adminUsers: [...state.adminUsers.filter((x) => x.id !== u.id), u].sort((a, b) =>
        a.email.localeCompare(b.email),
      ),
    };
    emit();
    syncCache();
    logAction("create", "user", `Created User: ${u.email} (Role: ${u.role})`);
    return u;
  },
  update: async (id: string, patch: Partial<Omit<CustomUser, "id"> & { password?: string }>) => {
    await assertAuthenticatedSession();
    const payload: any = {};
    if (patch.email !== undefined) payload.email = patch.email.trim();
    if (patch.role !== undefined) payload.role = patch.role;
    if (patch.adminPermissionOnly !== undefined)
      payload.admin_permission_only = patch.adminPermissionOnly;

    const { data } = await supabase
      .from("admin_users")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    // If updating current logged in user's password, use Supabase Auth
    if (patch.password && state.user?.id === id) {
      await supabase.auth.updateUser({ password: patch.password });
    }

    if (data) {
      const u = mapUser(data);
      state = { ...state, adminUsers: state.adminUsers.map((usr) => (usr.id === id ? u : usr)) };
      emit();
      syncCache();
      logAction("update", "user", `Updated User: ${u.email} (Role: ${u.role})`);
    }
  },
  remove: async (id: string) => {
    await assertAuthenticatedSession();
    const target = state.adminUsers.find((u) => u.id === id);
    await supabase.from("admin_users").delete().eq("id", id);
    state = { ...state, adminUsers: state.adminUsers.filter((usr) => usr.id !== id) };
    emit();
    syncCache();
    if (target) {
      logAction("delete", "user", `Deleted User: ${target.email}`);
    }
  },
  delete: async (id: string) => {
    return adminUserActions.remove(id);
  },
};
