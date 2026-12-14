import { randomUUID } from 'node:crypto';
import { firestore } from '@/lib/firebase/admin';
import { requireUser, errorJson } from '@/lib/api';
import { identifyCar } from '@/lib/identifyCar';
import { pointsForRarity } from '@/lib/score';
import { FieldValue } from 'firebase-admin/firestore';

export const runtime = 'nodejs';
export const maxDuration = 60;
const MAX_PHOTO = 4 * 1024 * 1024; // Stay below Vercel function request body limits.
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
function correctMagic(bytes: Buffer, mime: string) {
  if (mime === 'image/jpeg') return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  if (mime === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
}
function normalizeCar(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
}
export async function POST(req: Request) {
  const uid = await requireUser();
  if (!uid) return errorJson('Sign in first', 401);
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > 4.5 * 1024 * 1024) return errorJson('Photo too large. Retake at a lower resolution.', 413);
  const form = await req.formData().catch(() => null);
  if (!form) return errorJson('Invalid form data');
  const rawName = form.get('name');
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (name.length > 80) return errorJson('Name must be at most 80 characters');
  const file = form.get('photo');
  if (!(file instanceof File) || !file.size) return errorJson('A car photo is required');
  if (!TYPES.includes(file.type) || file.size > MAX_PHOTO) return errorJson('JPEG/PNG/WebP up to 4 MB only');
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!correctMagic(bytes, file.type)) return errorJson('Invalid image signature');

  try {
    const db = firestore();
    const profile = db.collection('profiles').doc(uid);
    const p = await profile.get();
    if (!p.exists || !p.data()?.displayName) return errorJson('Choose a display name first');

    // Image bytes are sent to Gemini and discarded, not permanently stored.
    const car = await identifyCar(name, { mime: file.type, data: bytes.toString('base64') });
    if (!car.valid) return errorJson('No recognizable car found', 422);
    const points = pointsForRarity(car.rarity);
    const identity = [car.make, car.model, car.generation_or_years].map(normalizeCar).join('|');
    const unique = profile.collection('collectedCars').doc(encodeURIComponent(identity));
    const id = randomUUID();

    await db.runTransaction(async tx => {
      const [dupe, current] = await Promise.all([tx.get(unique), tx.get(profile)]);
      if (dupe.exists) throw Error('Already spotted!');
      if (!current.exists) throw Error('Profile missing');
      const { valid, ...details } = car;
      tx.create(db.collection('spots').doc(id), {
        ...details, userId: uid, points, identity, createdAt: FieldValue.serverTimestamp()
      });
      tx.create(unique, { userId: uid, spotId: id, createdAt: FieldValue.serverTimestamp() });
      tx.update(profile, { points: FieldValue.increment(points), spots: FieldValue.increment(1) });
    });
    return Response.json({ id, ...car, points });
  } catch (e) {
    if (e instanceof Error && e.message === 'Already spotted!') return errorJson('Already spotted!', 409);
    console.error('Could not verify sighting', e instanceof Error ? e.name : 'Unknown error');
    return errorJson('Could not verify sighting. Check configuration and try again.', 502);
  }
}
