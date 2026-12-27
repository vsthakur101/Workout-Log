import { MongoClient } from 'mongodb';

async function database() {
  if (!globalThis.workoutLogConnection) {
    const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', {
      serverSelectionTimeoutMS: 2500
    });
    globalThis.workoutLogConnection = client.connect().catch(async error => {
      delete globalThis.workoutLogConnection;
      await client.close();
      throw error;
    });
  }

  const client = await globalThis.workoutLogConnection;
  return client.db(process.env.MONGODB_DB || 'workout_log');
}

export async function workouts() {
  return (await database()).collection('exercises');
}

export async function plans() {
  return (await database()).collection('plans');
}

export async function oneRepMaxes() {
  return (await database()).collection('one_rep_maxes');
}
