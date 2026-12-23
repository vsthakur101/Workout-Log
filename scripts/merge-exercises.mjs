// Renames duplicate exercises in the log. Prints a dry run unless --apply is given.
// Usage: node --env-file=.env scripts/merge-exercises.mjs path/to/renames.json [--apply]
// The JSON file maps old names to the name to keep, e.g. { "Leg curl": "Leg Curl" }.
// With --apply, the whole collection is first copied to exercises_backup_<timestamp>.
import { readFile } from 'node:fs/promises';
import { MongoClient } from 'mongodb';

const [file, flag] = process.argv.slice(2);
if (!file) throw new Error('Pass the path to a renames JSON file.');
const renames = Object.entries(JSON.parse(await readFile(file, 'utf8')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
try {
  const db = client.db(process.env.MONGODB_DB || 'workout_log');
  const exercises = db.collection('exercises');
  if (flag === '--apply') {
    const all = await exercises.find().toArray();
    const name = 'exercises_backup_' + new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    await db.collection(name).insertMany(all);
    const copied = await db.collection(name).countDocuments();
    if (copied !== all.length) throw new Error('Backup is incomplete; nothing was renamed.');
    console.log('Backed up ' + copied + ' entries to ' + name);
  }
  for (const [from, to] of renames) {
    const count = flag === '--apply'
      ? (await exercises.updateMany({ exercise: from }, { $set: { exercise: to } })).modifiedCount
      : await exercises.countDocuments({ exercise: from });
    console.log((flag === '--apply' ? 'Renamed ' : 'Would rename ') + count + ': ' + from + ' -> ' + to);
  }
} finally {
  await client.close();
}
