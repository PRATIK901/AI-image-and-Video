import { handleBetaLink } from "@/server/beta-links";

// GET /r/<code> — a workspace's referral link (shown on /app/referrals).
export async function GET(request: Request, ctx: RouteContext<"/r/[code]">) {
  const { code } = await ctx.params;
  return handleBetaLink(request, "referral", code);
}
