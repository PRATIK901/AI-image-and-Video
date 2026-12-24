import "server-only";

import { cache } from "react";
import type { ChecklistId } from "@config/app";
import { galleryPageSize } from "@config/images";
import { ledgerRanges } from "@config/billing";
import { siteConfig } from "@config/site";
import { ledgerPage, ledgerTypes, type CreditLot, type LedgerFilters } from "@/lib/billing";
import type { StudioKind } from "@/lib/studio";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProfile, requireOnboardedUser } from "@/server/account";

// Data for the signed-in app. Everything goes through the user's own Supabase client, so Row
// Level Security decides what they can see. `cache` = each query runs once per request.
// All of these read cookies: call them inside <Suspense>.

/** The signed-in user, their current workspace, all their workspaces and the credit balance. */
export const getAppContext = cache(async () => {
  const { user, workspaceId } = await requireOnboardedUser();
  const supabase = await createSupabaseServerClient();
  const [profile, memberships, balance] = await Promise.all([
    getProfile(user.id),
    supabase
      .from("workspace_members")
      .select("role, workspaces(id, name, currency, country)")
      .eq("user_id", user.id)
      .order("created_at"),
    supabase
      .from("workspace_credit_balance")
      .select("balance")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);

  const workspaces = (memberships.data ?? []).flatMap((row) =>
    row.workspaces ? [{ ...row.workspaces, role: row.role }] : [],
  );
  const current = workspaces.find((workspace) => workspace.id === workspaceId);

  return {
    user: { id: user.id, email: user.email, name: profile?.full_name ?? "" },
    workspace: {
      id: workspaceId,
      name: current?.name ?? "",
      currency: current?.currency ?? siteConfig.defaultCurrency,
      /** ISO code, e.g. "IN" (null = not asked yet). */
      country: current?.country ?? null,
      role: current?.role ?? "member",
    },
    workspaces,
    credits: balance.data?.balance ?? 0,
  };
});

/** Which home-checklist steps are done (brand kit, product, a finished ad). */
export async function getChecklist(workspaceId: string): Promise<Record<ChecklistId, boolean>> {
  const supabase = await createSupabaseServerClient();
  const count = { count: "exact", head: true } as const;
  const [kits, products, ads] = await Promise.all([
    supabase.from("brand_kits").select("id", count).eq("workspace_id", workspaceId),
    supabase.from("products").select("id", count).eq("workspace_id", workspaceId),
    supabase
      .from("ad_variants")
      .select("id", count)
      .eq("workspace_id", workspaceId)
      .eq("status", "ready"),
  ]);
  return {
    brandKit: (kits.count ?? 0) > 0,
    product: (products.count ?? 0) > 0,
    ad: (ads.count ?? 0) > 0,
  };
}

/** Does the workspace have a finished ad outside this project? (No = its first ad: confetti.) */
export async function hasReadyAds(workspaceId: string, exceptProjectId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ad_variants")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("status", "ready")
    .neq("project_id", exceptProjectId)
    .limit(1);
  // a failed query counts as "yes": better no confetti than confetti every time
  return data === null || data.length > 0;
}

export type AdCard = {
  id: string;
  /** The ad project (its status page: adHref(projectId)). */
  projectId: string;
  title: string;
  hook: string | null;
  language: string;
  tier: string;
  status: string;
  createdAt: string;
};

/** Newest ads (variants) of the workspace. */
export async function getRecentAds(workspaceId: string, limit = 8): Promise<AdCard[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ad_variants")
    .select("id, project_id, hook_text, language, tier, status, created_at, ad_projects(name)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((ad) => ({
    id: ad.id,
    projectId: ad.project_id,
    title: ad.ad_projects?.name ?? "Untitled ad",
    hook: ad.hook_text,
    language: ad.language,
    tier: ad.tier,
    status: ad.status,
    createdAt: ad.created_at,
  }));
}

export type UsageDay = { date: string; label: string; used: number };

const INDIA = "Asia/Kolkata";
const dayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: INDIA }); // 2026-12-17
const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-IN", { timeZone: INDIA, day: "numeric", month: "short" });

/** Credits spent per day for the last `days` days (India time). Reserve − refunds − give-backs. */
export async function getCreditUsage(workspaceId: string, days = 14): Promise<UsageDay[]> {
  const supabase = await createSupabaseServerClient();
  const now = new Date();
  const start = new Date(now.getTime() - (days - 1) * 86_400_000);
  start.setUTCHours(0, 0, 0, 0);

  const { data } = await supabase
    .from("credit_ledger")
    .select("amount, type, created_at")
    .eq("workspace_id", workspaceId)
    .in("type", ["reserve", "commit", "refund"])
    .gte("created_at", start.toISOString());

  const spent = new Map<string, number>();
  for (const row of data ?? []) {
    const key = dayKey(new Date(row.created_at));
    spent.set(key, (spent.get(key) ?? 0) - row.amount);
  }

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now.getTime() - (days - 1 - index) * 86_400_000);
    return {
      date: dayKey(date),
      label: dayLabel(date),
      used: Math.max(0, spent.get(dayKey(date)) ?? 0),
    };
  });
}

/** Products of the workspace, newest first, each with its main photo (if any). */
export async function listProducts(workspaceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("products")
    .select(
      "id, name, brand, price, currency, source_url, benefits, created_at, product_images(storage_key, sort_order)",
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "product_images" })
    .limit(1, { referencedTable: "product_images" });
  return data ?? [];
}

/** One product with all its photos (in order), or null if it isn't in this workspace. */
export async function getProduct(workspaceId: string, productId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("products")
    .select(
      "id, name, brand, description, price, currency, source_url, benefits, target_customer, pain_points, created_at, product_images(id, storage_key, source, sort_order)",
    )
    .eq("id", productId)
    .eq("workspace_id", workspaceId)
    .order("sort_order", { referencedTable: "product_images" })
    .maybeSingle();
  return data;
}

export type ProductRow = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export async function listBrandKits(workspaceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("brand_kits")
    // one string literal: Supabase reads the column names from it to type the result
    .select(
      "id, name, is_default, logo_key, logo_dark_key, primary_color, secondary_color, accent_color, font, tone_of_voice, cta_text, end_card_style, website_url, instagram_handle",
    )
    .eq("workspace_id", workspaceId)
    .order("created_at");
  return data ?? [];
}

export type BrandKitRow = Awaited<ReturnType<typeof listBrandKits>>[number];

/** The shared presenter library with its tags (enabled presenters only, by RLS). */
export async function listPresenters() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("presenters")
    // never generation_prompt: users can't read it (column grants)
    .select(
      "id, slug, name, gender, age_range, region, ethnicity, setting, vibe, languages, description, preview_image_key, preview_video_key",
    )
    .order("sort_order");
  return data ?? [];
}

export type PresenterRow = Awaited<ReturnType<typeof listPresenters>>[number];

/** The shared voice library (enabled voices only, by RLS), in sort order. */
export async function listVoices() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("voices")
    .select("id, name, language, gender, accent, style, preview_audio_key, sample_text")
    .order("sort_order");
  return data ?? [];
}

/** Unfinished create-ad drafts of the workspace, last edited first. */
export async function listDrafts(workspaceId: string, limit = 6) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ad_projects")
    .select("id, name, settings, updated_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "draft")
    .order("updated_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

/** One ad project of the workspace (draft or started), or null. */
export async function getAdProject(workspaceId: string, projectId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ad_projects")
    .select("id, name, status, settings, product_id, share_id, created_at, updated_at")
    .eq("id", projectId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  return data;
}

/** The ads (main ad + hook variations) of one project, main ad first. */
export async function listProjectVariants(workspaceId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ad_variants")
    .select(
      "id, kind, parent_variant_id, hook_text, language, tier, formats, status, watermarked, error, captions, caption_rerenders, outputs, thumbnail_key, created_at",
    )
    .eq("workspace_id", workspaceId)
    .eq("project_id", projectId)
    .order("created_at");
  return (data ?? []).sort((a, b) => Number(b.kind === "original") - Number(a.kind === "original"));
}

/**
 * The jobs (one per step, retries included) and render tasks of an ad project, for its live
 * timeline. Only columns users may read (our cost column is hidden from them).
 */
export async function listProjectProgress(workspaceId: string, projectId: string) {
  const supabase = await createSupabaseServerClient();
  const [{ data: jobs }, { data: renders }] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, step, status, waiting, error, created_at, started_at")
      .eq("workspace_id", workspaceId)
      .eq("ad_project_id", projectId),
    supabase
      .from("render_tasks")
      .select("id, ad_variant_id, kind, format, status, created_at, started_at")
      .eq("workspace_id", workspaceId)
      .eq("ad_project_id", projectId),
  ]);
  return { jobs: jobs ?? [], renders: renders ?? [] };
}

/** Ids of the presenters this user marked as favourite. */
export async function listFavoritePresenterIds(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("presenter_favorites")
    .select("presenter_id")
    .eq("user_id", userId);
  return (data ?? []).map((row) => row.presenter_id);
}

/** The signed-in person's email switches (no row yet = everything on). */
export async function getEmailPreferences(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("email_preferences")
    .select("ad_updates, credit_alerts, monthly_summary")
    .eq("user_id", userId)
    .maybeSingle();
  return data ?? { ad_updates: true, credit_alerts: true, monthly_summary: true };
}

/**
 * One page of the credit history for the billing page, newest first, with the filters from
 * the address. Rows that change nothing (a finished job's 0) are left out. `total` = all
 * matching rows.
 */
export async function getLedgerPage(workspaceId: string, filters: LedgerFilters) {
  const supabase = await createSupabaseServerClient();
  const { from, to } = ledgerPage(filters.page);
  let query = supabase
    .from("credit_ledger")
    .select("id, amount, type, note, created_at, expires_at, jobs(kind)", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .neq("amount", 0)
    .order("created_at", { ascending: false })
    .range(from, to);
  const types = ledgerTypes(filters.kind);
  if (types) query = query.in("type", [...types]);
  const days = ledgerRanges.find((range) => range.id === filters.range)?.days;
  if (days) query = query.gte("created_at", new Date(Date.now() - days * 86_400_000).toISOString());
  const { data, count } = await query;
  return { rows: data ?? [], total: count ?? 0 };
}

export type LedgerRow = Awaited<ReturnType<typeof getLedgerPage>>["rows"][number];

/** The live plan (trialing / active / payment due), or null on the free trial. */
export async function getSubscription(workspaceId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("subscriptions")
    .select("plan_id, status, current_period_start, current_period_end, cancel_at_period_end")
    .eq("workspace_id", workspaceId)
    .in("status", ["trialing", "active", "past_due"])
    .maybeSingle();
  return data;
}

/** Credit batches still valid (for "… credits expire on …", see creditSchedule()). */
export async function getCreditLots(workspaceId: string): Promise<CreditLot[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("credit_ledger")
    .select("amount, expires_at")
    .eq("workspace_id", workspaceId)
    .gt("amount", 0)
    .in("type", ["trial", "topup", "grant", "bonus"])
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);
  return (data ?? []).map((row) => ({ amount: row.amount, expiresAt: row.expires_at }));
}

/**
 * Payments of the workspace (only owners and admins may see them: Row Level Security). The
 * invoice list on the billing page; real invoice PDFs come with the payment company.
 */
export async function getPayments(workspaceId: string, limit = 24) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("payments")
    .select(
      "id, amount_minor, currency, status, credits, description, invoice_number, paid_at, created_at",
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

// ---------- image studio ----------

const STUDIO_COLUMNS =
  "id, kind, preset, aspect, status, storage_key, content_type, width, height, duration_seconds, error, created_at, product_id, source_image_id, products(name)";

/**
 * The image studio gallery, newest first, `galleryPageSize` at a time (`before` = the
 * created_at of the last item shown). `hasMore` says if there is another page.
 */
export async function listStudioImages(
  workspaceId: string,
  options: { kinds: StudioKind[] | null; before?: string | null },
) {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("studio_images")
    .select(STUDIO_COLUMNS)
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(galleryPageSize + 1);
  if (options.kinds) query = query.in("kind", options.kinds);
  if (options.before && !Number.isNaN(Date.parse(options.before))) {
    query = query.lt("created_at", options.before);
  }
  const { data } = await query;
  const rows = data ?? [];
  return { items: rows.slice(0, galleryPageSize), hasMore: rows.length > galleryPageSize };
}

export type StudioRow = Awaited<ReturnType<typeof listStudioImages>>["items"][number];

/** One gallery item of the workspace (for the creative editor), or null. */
export async function getStudioImage(workspaceId: string, imageId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(imageId)) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("studio_images")
    .select(STUDIO_COLUMNS)
    .eq("id", imageId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  return data;
}
