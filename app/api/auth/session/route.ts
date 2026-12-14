import { adminAuth, cookieName, sessionUser } from "@/lib/firebase/admin";
import { errorJson } from "@/lib/api";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const { token } = await request.json().catch(() => ({}));
  if (typeof token !== "string" || token.length > 10000)
    return errorJson("Invalid token");
  try {
    const decoded = await adminAuth().verifyIdToken(token, true);
    const existing = await sessionUser();
    if (existing?.uid === decoded.uid) return Response.json({ ok: true });
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60)
      return errorJson("Recent login required", 401);
    const value = await adminAuth().createSessionCookie(token, {
      expiresIn: 5 * 24 * 60 * 60 * 1000,
    });
    return new Response(JSON.stringify({ ok: true }), {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `${cookieName}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${5 * 24 * 60 * 60}`,
      },
    });
  } catch {
    return errorJson("Invalid or expired authentication token", 401);
  }
}
