import { readUnsubscribeToken, unsubscribe } from "@/server/email-unsubscribe";

// One-click unsubscribe (RFC 8058): email apps POST here when someone presses their
// "Unsubscribe" button (the List-Unsubscribe header of our optional emails). The signed token
// says who and which kind of email. GET (someone opened the address) goes to the page with a
// button instead, so link checkers can't unsubscribe people.

const tokenOf = (request: Request) => new URL(request.url).searchParams.get("token");

export async function POST(request: Request) {
  const target = readUnsubscribeToken(tokenOf(request));
  if (!target) return new Response("Invalid link", { status: 400 });
  const done = await unsubscribe(target.userId, target.category);
  return new Response(null, { status: done ? 200 : 500 });
}

export async function GET(request: Request) {
  const token = tokenOf(request) ?? "";
  return Response.redirect(
    new URL(`/email/unsubscribe?token=${encodeURIComponent(token)}`, request.url),
    303,
  );
}
