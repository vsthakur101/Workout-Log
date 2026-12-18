import { plans } from '../../../lib/workouts';

export const dynamic = 'force-dynamic';

const kinds = new Set(['workout', 'diet']);

export async function GET(request) {
  const kind = new URL(request.url).searchParams.get('kind');
  if (!kinds.has(kind)) return Response.json({ error: 'Unknown plan.' }, { status: 400 });
  try {
    const plan = await (await plans()).findOne({ _id: kind });
    if (!plan) return Response.json({ error: 'No plan saved yet.' }, { status: 404 });
    const { _id, ...rest } = plan;
    return Response.json({ kind: _id, ...rest });
  } catch (error) {
    console.error('Plan database request failed', error.name);
    return Response.json({ error: 'Could not reach MongoDB. Check that it is running and try again.' }, { status: 503 });
  }
}
