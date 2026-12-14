import { firestore } from '@/lib/firebase/admin';
import { requireUser, errorJson } from '@/lib/api';
export const runtime = 'nodejs';
export async function GET() {
  const uid = await requireUser();
  if (!uid) return errorJson('Sign in first', 401);
  try {
    const db = firestore();
    const [profile, spots] = await Promise.all([
      db.collection('profiles').doc(uid).get(),
      db.collection('spots').where('userId', '==', uid).orderBy('createdAt', 'desc').limit(100).get()
    ]);
    const items = spots.docs.map(d => {
      const v = d.data();
      return {
        id: d.id, make: v.make, model: v.model, generation_or_years: v.generation_or_years,
        rarity: v.rarity, why: v.why, points: v.points,
        createdAt: v.createdAt?.toDate?.().toISOString() ?? null
      };
    });
    return Response.json({ displayName: profile.data()?.displayName || '', spots: items },
      { headers: { 'Cache-Control': 'private,no-store' } });
  } catch {
    return errorJson('Unable to load garage', 503);
  }
}
