// Upserts plan documents into the `plans` collection.
// Usage: node --env-file=.env scripts/seed-plans.mjs path/to/plans.json
// The JSON file holds an array of plans, each with `kind` set to "workout" or "diet".
import { readFile } from 'node:fs/promises';
import { MongoClient } from 'mongodb';

const file = process.argv[2];
if (!file) throw new Error('Pass the path to a plans JSON file.');
const items = JSON.parse(await readFile(file, 'utf8'));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
try {
  const collection = client.db(process.env.MONGODB_DB || 'workout_log').collection('plans');
  for (const { kind, ...plan } of items) {
    if (!['workout', 'diet'].includes(kind)) throw new Error('Unknown plan kind: ' + kind);
    await collection.replaceOne({ _id: kind }, { ...plan, updatedAt: new Date() }, { upsert: true });
    console.log('Saved ' + kind + ' plan');
  }
} finally {
  await client.close();
}
