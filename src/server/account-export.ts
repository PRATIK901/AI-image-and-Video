import "server-only";

import { exportFiles, type ExportFile } from "@/lib/account-export";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// "Download my data": everything we keep about a person and the workspaces they belong to,
// read with the admin client but only for their own memberships (a person can only ask for
// their own data: the route takes the id from their session). Columns are listed by name:
// no internal ids of other people, our costs, provider payloads or hidden prompts.

const db = () => createSupabaseAdminClient();

const rows = <T>(result: { data: T[] | null; error: { message: string } | null }, what: string) => {
  if (result.error) throw new Error(`Couldn't read ${what}: ${result.error.message}`);
  return result.data ?? [];
};

export type AccountExport = {
  /** account.json */
  data: Record<string, unknown>;
  files: ExportFile[];
  brand: string;
};

export async function collectAccountExport(userId: string): Promise<AccountExport> {
  const [profile, declarations, preferences, memberships] = await Promise.all([
    db()
      .from("profiles")
      .select("full_name, email, job_role, created_at, onboarded_at, analytics_consent")
      .eq("id", userId)
      .maybeSingle(),
    db().from("declarations").select("kind, version, accepted_at").eq("user_id", userId),
    db()
      .from("email_preferences")
      .select("ad_updates, credit_alerts, monthly_summary")
      .eq("user_id", userId)
      .maybeSingle(),
    db()
      .from("workspace_members")
      .select(
        "role, workspace_id, workspaces(name, currency, country, category, gstin, created_at)",
      )
      .eq("user_id", userId),
  ]);
  const members = rows(memberships, "your workspaces");
  const ids = members.map((member) => member.workspace_id);
  const none = ["00000000-0000-0000-0000-000000000000"]; // .in() needs at least one value
  const scope = ids.length > 0 ? ids : none;

  const [kits, products, images, projects, variants, studio, ledger, payments, plans, feedback] =
    await Promise.all([
      db()
        .from("brand_kits")
        .select(
          "id, workspace_id, name, is_default, primary_color, secondary_color, accent_color, font, tone_of_voice, cta_text, end_card_style, end_card_text, website_url, instagram_handle, default_language, logo_key, logo_dark_key, created_at",
        )
        .in("workspace_id", scope),
      db()
        .from("products")
        .select(
          "id, workspace_id, name, brand, category, description, benefits, pain_points, target_customer, price, currency, source_url, details, created_at",
        )
        .in("workspace_id", scope),
      db()
        .from("product_images")
        .select("product_id, storage_key, source, sort_order, is_ai_generated")
        .in("workspace_id", scope),
      db()
        .from("ad_projects")
        .select("id, workspace_id, name, status, template, hook_style, created_at")
        .in("workspace_id", scope),
      db()
        .from("ad_variants")
        .select(
          "id, project_id, kind, parent_variant_id, hook_text, script, language, tier, status, formats, outputs, duration_seconds, created_at",
        )
        .in("workspace_id", scope),
      db()
        .from("studio_images")
        .select("id, workspace_id, kind, preset, status, aspect, storage_key, created_at")
        .in("workspace_id", scope),
      db()
        .from("credit_ledger")
        .select("workspace_id, amount, type, note, expires_at, created_at")
        .in("workspace_id", scope)
        .order("created_at"),
      db()
        .from("payments")
        .select(
          "workspace_id, amount_minor, currency, status, credits, description, invoice_number, paid_at, created_at",
        )
        .in("workspace_id", scope),
      db()
        .from("subscriptions")
        .select(
          "workspace_id, plan_id, status, current_period_start, current_period_end, canceled_at",
        )
        .in("workspace_id", scope),
      db().from("feedback").select("message, page, created_at").eq("user_id", userId),
    ]);

  const projectRows = rows(projects, "your ads");
  const variantRows = rows(variants, "your ad versions");
  const productRows = rows(products, "your products");
  const kitRows = rows(kits, "your brand kits");
  const studioRows = rows(studio, "your images");
  const files = exportFiles({
    workspaceIds: ids,
    projects: projectRows,
    variants: variantRows,
    products: productRows,
    productImages: rows(images, "your product photos"),
    brandKits: kitRows,
    studioImages: studioRows,
  });

  // each workspace's rows (the workspace id is already the parent's)
  const inWorkspace = <T extends { workspace_id: string }>(list: T[], id: string) =>
    list
      .filter((item) => item.workspace_id === id)
      .map((item) => {
        const { workspace_id: omitted, ...rest } = item;
        void omitted;
        return rest;
      });
  const data = {
    person: profile.data,
    declarations: rows(declarations, "your declarations"),
    emailPreferences: preferences.data,
    feedback: rows(feedback, "your feedback"),
    workspaces: members.map((member) => ({
      ...member.workspaces,
      yourRole: member.role,
      brandKits: inWorkspace(kitRows, member.workspace_id),
      products: inWorkspace(productRows, member.workspace_id),
      ads: inWorkspace(projectRows, member.workspace_id).map((project) => ({
        ...project,
        versions: variantRows.filter((variant) => variant.project_id === project.id),
      })),
      images: inWorkspace(studioRows, member.workspace_id),
      creditHistory: inWorkspace(rows(ledger, "your credit history"), member.workspace_id),
      payments: inWorkspace(rows(payments, "your payments"), member.workspace_id),
      plans: inWorkspace(rows(plans, "your plans"), member.workspace_id),
    })),
  };
  const brand = members[0]?.workspaces?.name ?? "account";
  return { data, files, brand };
}
