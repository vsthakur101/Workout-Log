import { ObjectId } from 'mongodb';
import { workouts } from '../../../lib/workouts';

export const dynamic = 'force-dynamic';

function parseEntry(input) {
  if (!input || typeof input.exercise !== 'string' || typeof input.date !== 'string') return null;
  const exercise = input.exercise.trim().replace(/\s+/g, ' ');
  const date = input.date;
  const parsedDate = new Date(date + 'T00:00:00Z');
  if (!exercise || exercise.length > 80 || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return null;
  if (!Array.isArray(input.sets) || !input.sets.length || input.sets.length > 100) return null;

  const sets = [];
  for (const set of input.sets) {
    if (!set || !Number.isSafeInteger(set.reps) || set.reps < 1 ||
        !Number.isFinite(set.weight) || set.weight < 0 || set.weight > 100000) return null;
    sets.push({ reps: set.reps, weight: set.weight });
  }
  return { exercise, date, sets };
}

function serialize({ _id, exercise, date, sets }) {
  return { id: _id.toHexString(), exercise, date, sets };
}

function invalid(message, status = 400) {
  return Response.json({ error: message }, { status });
}

function unavailable(error) {
  console.error('Workout database request failed', error.name);
  return invalid('Could not reach MongoDB. Check that it is running and try again.', 503);
}

export async function GET() {
  try {
    const entries = await (await workouts()).find().sort({ date: -1, _id: 1 }).toArray();
    return Response.json(entries.map(serialize));
  } catch (error) {
    return unavailable(error);
  }
}

export async function POST(request) {
  const entry = parseEntry(await request.json().catch(() => null));
  if (!entry) return invalid('Enter a valid date, exercise, and sets.');
  try {
    const result = await (await workouts()).insertOne(entry);
    return Response.json(serialize({ ...entry, _id: result.insertedId }), { status: 201 });
  } catch (error) {
    return unavailable(error);
  }
}

export async function PATCH(request) {
  const input = await request.json().catch(() => null);
  const entry = parseEntry(input);
  if (!entry || typeof input.id !== 'string' || !ObjectId.isValid(input.id)) {
    return invalid('Enter a valid date, exercise, and sets.');
  }
  try {
    const id = new ObjectId(input.id);
    const result = await (await workouts()).updateOne({ _id: id }, { $set: entry });
    if (!result.matchedCount) return invalid('This exercise was already removed.', 404);
    return Response.json(serialize({ ...entry, _id: id }));
  } catch (error) {
    return unavailable(error);
  }
}

export async function DELETE(request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id || !ObjectId.isValid(id)) return invalid('Invalid exercise ID.');
  try {
    await (await workouts()).deleteOne({ _id: new ObjectId(id) });
    return new Response(null, { status: 204 });
  } catch (error) {
    return unavailable(error);
  }
}
