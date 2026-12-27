import { isValidDate, LIFTS } from '../../../lib/one-rep-max';
import { oneRepMaxes } from '../../../lib/workouts';

export const dynamic = 'force-dynamic';

const lifts = new Set(LIFTS.map(lift => lift.key));

function serialize({ _id, lift, date, weight }) {
  return { id: _id, lift, date, weight };
}

function invalid(message, status = 400) {
  return Response.json({ error: message }, { status });
}

function unavailable(error) {
  console.error('1RM database request failed', error.name);
  return invalid('Could not reach MongoDB. Check that it is running and try again.', 503);
}

export async function GET() {
  try {
    const maxes = await (await oneRepMaxes()).find().sort({ date: -1, lift: 1 }).toArray();
    return Response.json(maxes.map(serialize));
  } catch (error) {
    return unavailable(error);
  }
}

// One max per lift per day: saving the same lift and date again corrects the earlier number.
export async function POST(request) {
  const input = await request.json().catch(() => null);
  if (!input || !lifts.has(input.lift) || !isValidDate(input.date) ||
      !Number.isFinite(input.weight) || input.weight <= 0 || input.weight > 1000) {
    return invalid('Choose a lift, a valid date, and a weight between 0 and 1000 kg.');
  }
  const max = { _id: input.lift + ':' + input.date, lift: input.lift, date: input.date, weight: input.weight };
  try {
    await (await oneRepMaxes()).replaceOne({ _id: max._id }, max, { upsert: true });
    return Response.json(serialize(max), { status: 201 });
  } catch (error) {
    return unavailable(error);
  }
}

export async function DELETE(request) {
  const [lift, date] = (new URL(request.url).searchParams.get('id') || '').split(':');
  if (!lifts.has(lift) || !isValidDate(date)) return invalid('Invalid 1RM ID.');
  try {
    await (await oneRepMaxes()).deleteOne({ _id: lift + ':' + date });
    return new Response(null, { status: 204 });
  } catch (error) {
    return unavailable(error);
  }
}
