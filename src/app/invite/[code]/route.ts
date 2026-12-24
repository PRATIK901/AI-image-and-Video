import { handleBetaLink } from "@/server/beta-links";

// GET /invite/<code> — a beta invite link (codes are made in /admin/invites).
export async function GET(request: Request, ctx: RouteContext<"/invite/[code]">) {
  const { code } = await ctx.params;
  return handleBetaLink(request, "invite", code);
}
