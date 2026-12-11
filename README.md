# Workout Log

A local Next.js app for logging multiple exercises per day and comparing sessions by exercise. Each set records reps and weight in kilograms.

## Run locally

1. Start MongoDB Community Server on localhost, or set `MONGODB_URI` in `.env.local` to point to your MongoDB instance. The app defaults to `mongodb://127.0.0.1:27017` and the database `workout_log`. See `.env.example` for the connection settings.
2. Run `npm ci` and `npm run dev`.
3. Open [localhost:3000](http://localhost:3000).

If you already use Docker, run this to start a local MongoDB instance with durable storage:

```sh
docker run -d --name workout-log-mongo -p 127.0.0.1:27017:27017 -v workout-log-mongo:/data/db mongo:8.0
```

Use **Daily log** to choose a date and add, edit, or remove exercises. Use **Progress** to pick an exercise and view both its chart and the full set history. The chart shows one point per day for that exercise. If several sets use the same heaviest weight, the chart shows the one with the most reps.
