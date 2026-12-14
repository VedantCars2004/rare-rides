import { requireUser } from "@/lib/api";
import { getLeague } from "@/lib/firebase/league";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
export async function GET() {
  const uid = await requireUser();
  if (!uid)
    return Response.json(
      { error: "Sign in to see your friends leaderboard." },
      { status: 401, headers },
    );
  try {
    return Response.json(await getLeague(uid), { headers });
  } catch {
    return Response.json(
      { error: "Leaderboard unavailable" },
      { status: 503, headers },
    );
  }
}
