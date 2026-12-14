import { firestore } from "@/lib/firebase/admin";
import { requireUser, errorJson } from "@/lib/api";
export const runtime = "nodejs";
export async function GET() {
  const uid = await requireUser();
  if (!uid) return errorJson("Sign in first", 401);
  try {
    const db = firestore();
    const [profile, spots] = await Promise.all([
      db.collection("profiles").doc(uid).get(),
      db.collection("spots").where("userId", "==", uid).get(),
    ]);
    const items = spots.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        make: v.make,
        model: v.model,
        generation_or_years: v.generation_or_years,
        rarity: v.rarity,
        why: v.why,
        points: v.points,
        createdAt: v.createdAt?.toDate?.().toISOString() ?? null,
        url: null,
      };
    });
    items.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    const p = profile.data();
    return Response.json(
      {
        displayName: p?.displayName || "",
        points: p?.points ?? items.reduce((sum, car) => sum + car.points, 0),
        totalSpots: p?.spots ?? items.length,
        joinedAt: p?.createdAt?.toDate?.().toISOString() ?? null,
        spots: items,
      },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch {
    return errorJson("Unable to load garage. Please try again.", 503);
  }
}
