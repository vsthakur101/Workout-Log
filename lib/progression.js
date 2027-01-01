// Trainer's rep-step method: at one weight, work through 3 → 5 → 7 reps, 3 sessions per step,
// then add weight and test the new weight at 5 reps.
export const SESSIONS_PER_STEP = 3;
const INCREMENT_KG = 2.5;
const STEPS = [3, 5, 7];
// Only these lifts get recommendations; names match exactly, ignoring case.
const MAIN_LIFTS = new Set(['squat', 'bench press', 'deadlift']);

// The step a session reached: the highest of 3/5/7 that every set at the top weight hit.
function stepFor(reps) {
  return STEPS.filter(step => reps >= step).at(-1) ?? 0;
}

// Groups entries by exercise (case-insensitive) and date. Each session keeps its heaviest
// weight and the fewest reps done at that weight.
function sessionsByExercise(entries) {
  const exercises = new Map();
  for (const { exercise, date, sets } of entries) {
    const key = exercise.toLowerCase();
    if (!exercises.has(key)) exercises.set(key, { name: exercise, days: new Map() });
    const days = exercises.get(key).days;
    days.set(date, [...(days.get(date) || []), ...sets]);
  }
  const result = new Map();
  for (const [key, { name, days }] of exercises) {
    const sessions = [...days].map(([date, sets]) => {
      const weight = Math.max(...sets.map(set => set.weight));
      const reps = Math.min(...sets.filter(set => set.weight === weight).map(set => set.reps));
      return { date, weight, reps };
    }).sort((a, b) => b.date.localeCompare(a.date));
    result.set(key, { name, sessions });
  }
  return result;
}

// One recommendation per main lift whose latest SESSIONS_PER_STEP+ sessions share the same
// weight and rep step. Sets at 0 kg and sessions under 3 reps are skipped.
export function weightIncreaseRecommendations(entries) {
  const recommendations = [];
  for (const [key, { name, sessions }] of sessionsByExercise(entries)) {
    if (!MAIN_LIFTS.has(key)) continue;
    const { weight, reps, date } = sessions[0];
    const step = stepFor(reps);
    if (!weight || !step) continue;
    let streak = 0;
    while (streak < sessions.length && sessions[streak].weight === weight &&
      stepFor(sessions[streak].reps) === step) streak++;
    if (streak < SESSIONS_PER_STEP) continue;

    const addWeight = step === 7;
    recommendations.push({
      key, name, weight, step, sessions: streak, lastDate: date,
      // A new weight is tested at 5 reps.
      nextWeight: addWeight ? Math.round((weight + INCREMENT_KG) * 100) / 100 : weight,
      nextReps: addWeight ? 5 : STEPS[STEPS.indexOf(step) + 1]
    });
  }
  return recommendations.sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.name.localeCompare(b.name));
}

// Short text for a recommendation, e.g. "try 112.5 kg for 5 reps" or "move to 7 reps at 110 kg".
export function nextStepText({ weight, nextWeight, nextReps }) {
  if (nextWeight === weight) return 'move to ' + nextReps + ' reps at ' + weight + ' kg';
  return 'try ' + nextWeight + ' kg for ' + nextReps + ' reps';
}
