// How many sessions in a row at the same top weight before we suggest adding weight.
export const SESSIONS_BEFORE_INCREASE = 3;
const INCREMENT_KG = 2.5;

// Groups entries by exercise (case-insensitive) and date, keeping each day's heaviest set.
function topWeightsByExercise(entries) {
  const exercises = new Map();
  for (const { exercise, date, sets } of entries) {
    const key = exercise.toLowerCase();
    if (!exercises.has(key)) exercises.set(key, { name: exercise, days: new Map() });
    const days = exercises.get(key).days;
    const top = Math.max(...sets.map(set => set.weight));
    days.set(date, Math.max(days.get(date) ?? 0, top));
  }
  return exercises;
}

// Returns one recommendation per exercise whose most recent sessions all used the same
// top weight, at least SESSIONS_BEFORE_INCREASE times in a row. Bodyweight work (0 kg) is skipped.
export function weightIncreaseRecommendations(entries) {
  const recommendations = [];
  for (const [key, { name, days }] of topWeightsByExercise(entries)) {
    const sessions = [...days].sort((a, b) => b[0].localeCompare(a[0]));
    const weight = sessions[0][1];
    if (!weight) continue;
    let streak = 0;
    while (streak < sessions.length && sessions[streak][1] === weight) streak++;
    if (streak < SESSIONS_BEFORE_INCREASE) continue;
    recommendations.push({
      key, name, weight, sessions: streak,
      lastDate: sessions[0][0],
      next: Math.round((weight + INCREMENT_KG) * 100) / 100
    });
  }
  return recommendations.sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.name.localeCompare(b.name));
}
