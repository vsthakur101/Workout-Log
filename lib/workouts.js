import { MongoClient } from 'mongodb';

export async function workouts() {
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
  return client.db(process.env.MONGODB_DB || 'workout_log').collection('exercises');
}
