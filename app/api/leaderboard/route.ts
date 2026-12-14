import { firestore } from "@/lib/firebase/admin";
export const runtime = "nodejs";
export async function GET() {
  try {
    const docs = await firestore()
      .collection("profiles")
      .orderBy("points", "desc")
      .limit(100)
      .get();
    const rows = docs.docs
      .map((d) => ({
        name: d.data().displayName || "Driver",
        points: d.data().points || 0,
        spots: d.data().spots || 0,
      }))
      .sort((a, b) => b.points - a.points);
    return Response.json(rows, {
      headers: { "Cache-Control": "public,max-age=0,s-maxage=30" },
    });
  } catch {
    return Response.json({ error: "Leaderboard unavailable" }, { status: 503 });
  }
}
