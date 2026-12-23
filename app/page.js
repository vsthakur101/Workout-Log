'use client';

import { useEffect, useRef, useState } from 'react';
import { nextStepText, weightIncreaseRecommendations } from '../lib/progression';

const emptySet = () => ({ reps: '', weight: '' });
const exerciseKey = name => name.toLowerCase();
const byDate = (a, b) => b.date.localeCompare(a.date);

function localDate() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(value => String(value).padStart(2, '0')).join('-');
}

function formatDate(date, options = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('en-GB', options).format(new Date(date + 'T12:00:00'));
}

async function request(url, options) {
  const response = await fetch(url, options);
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request failed. Try again.');
  return data;
}

function SetSummary({ sets }) {
  return <ol className="set-summary">
    {sets.map((set, index) => <li key={index}><span>Set {index + 1}</span> · {set.reps} reps × {set.weight} kg</li>)}
  </ol>;
}

// Logged names containing every typed word; names that start with the typed text come first.
function matchingNames(names, typed) {
  const query = exerciseKey(typed.trim());
  if (!query) return [];
  const words = query.split(/\s+/);
  const matches = names.filter(name => words.every(word => exerciseKey(name).includes(word)));
  if (matches.length === 1 && matches[0] === typed) return [];
  const rank = name => exerciseKey(name).startsWith(query) ? 0 : 1;
  return matches.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).slice(0, 6);
}

function ExerciseInput({ value, names, onChange }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = open ? matchingNames(names, value) : [];
  const expanded = matches.length > 0;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function pick(name) {
    onChange(name);
    close();
  }

  function handleKey(event) {
    if (!expanded || event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(current => current < 0 && step < 0 ? matches.length - 1 : (current + step + matches.length) % matches.length);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      pick(matches[active]);
    } else if (event.key === 'Escape') {
      close();
    }
  }

  return <div className="suggest">
    <input id="exercise-name" required maxLength={80} pattern=".*\S.*" placeholder="e.g. Bench press"
      role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={expanded}
      aria-controls="exercise-suggestions"
      aria-activedescendant={expanded && active >= 0 ? 'exercise-suggestion-' + active : undefined}
      value={value} onKeyDown={handleKey} onBlur={close}
      onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }} />
    <ul id="exercise-suggestions" role="listbox" aria-label="Previous exercises" hidden={!expanded}>
      {matches.map((name, index) => <li key={name} id={'exercise-suggestion-' + index} role="option"
        aria-selected={index === active}
        onMouseDown={event => event.preventDefault()} onClick={() => pick(name)}>{name}</li>)}
    </ul>
  </div>;
}

function IncreaseHint({ recommendation }) {
  if (!recommendation) return null;
  const { weight, step, sessions } = recommendation;
  return <p className="increase-hint">
    <strong>Ready to progress:</strong> {sessions} sessions in a row at {weight} kg × {step}+ reps.
    Next time, {nextStepText(recommendation)}, if the last set had 1–2 reps left.
  </p>;
}

function ProgressChart({ sessions }) {
  const plot = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(0);

  useEffect(() => {
    const container = plot.current;
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(Math.floor(entry.contentRect.width)));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const points = [...sessions].reverse().map(({ date, sets }) => ({
    date,
    ...sets.reduce((best, set) => set.weight > best.weight ||
      (set.weight === best.weight && set.reps > best.reps) ? set : best)
  }));
  const weights = points.map(point => point.weight);
  const minimum = Math.min(...weights);
  const maximum = Math.max(...weights);
  const step = Math.max(0.5, Math.ceil((maximum - minimum) / 8) * 2.5);
  const low = Math.max(0, Math.floor(minimum / step) * step);
  const high = Math.max(low + 2 * step, Math.ceil(maximum / step) * step);
  const ticks = [high, (high + low) / 2, low];
  const width = Math.max(availableWidth, 180, points.length * 145);
  const x = index => (index + 0.5) * width / points.length;
  const y = weight => 133 - (weight - low) / (high - low) * 96;
  const labelDate = date => formatDate(date, { day: 'numeric', month: 'short', year: '2-digit' });

  return <div className="chart-frame">
    <div className="axis" aria-hidden="true">{ticks.map(tick => <span key={tick}>{tick} kg</span>)}</div>
    <div className="plot" ref={plot} tabIndex={0} role="region" aria-label="Heaviest set chart">
      <svg role="img" aria-label="Heaviest weight by session. Each point includes the reps at that weight."
        viewBox={'0 0 ' + width + ' 172'} style={{ minWidth: width }}>
        {ticks.map(tick => <line key={tick} x1="0" x2={width} y1={y(tick)} y2={y(tick)} className="gridline" />)}
        <polyline points={points.map((point, index) => x(index) + ',' + y(point.weight)).join(' ')} className="trend" />
        {points.map((point, index) => <g key={point.date} textAnchor="middle">
          <circle cx={x(index)} cy={y(point.weight)} r="4.5" />
          <text x={x(index)} y={y(point.weight) - 12}>{point.weight} kg × {point.reps} reps</text>
          <text x={x(index)} y="157" className="chart-date">{labelDate(point.date)}</text>
        </g>)}
      </svg>
    </div>
    <ul className="visually-hidden">{points.map(point => <li key={point.date}>
      {labelDate(point.date)} · {point.weight} kg × {point.reps} reps
    </li>)}</ul>
  </div>;
}

function Progress({ entries, loading, recommendations }) {
  const [selection, setSelection] = useState('');
  const names = new Map(entries.map(entry => [exerciseKey(entry.exercise), entry.exercise]));
  const options = [...names].sort((a, b) => a[1].localeCompare(b[1]));
  const key = names.has(selection) ? selection : options[0]?.[0] ?? '';
  const groups = new Map();
  for (const entry of entries.filter(entry => exerciseKey(entry.exercise) === key).sort(byDate)) {
    groups.set(entry.date, [...(groups.get(entry.date) || []), ...entry.sets]);
  }
  const sessions = [...groups].map(([date, sets]) => ({ date, sets }));

  return <>
    <h1>Exercise progress</h1>
    {key && <>
      <label className="exercise-picker">Exercise
        <select value={key} onChange={event => setSelection(event.target.value)}>
          {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <IncreaseHint recommendation={recommendations.find(item => item.key === key)} />
      <section className="panel chart-panel" aria-labelledby="chart-heading">
        <h2 id="chart-heading">Heaviest set per session</h2>
        <ProgressChart sessions={sessions} />
      </section>
      <section className="history" aria-labelledby="history-heading">
        <h2 id="history-heading">Full set history</h2>
        {sessions.map(({ date, sets }) => <article className="session" key={date}>
          <h3><time dateTime={date}>{formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' })}</time></h3>
          <SetSummary sets={sets} />
        </article>)}
      </section>
    </>}
    {!key && <p className="panel empty">{loading ? 'Loading workouts…' : 'Log an exercise to see its progress here.'}</p>}
  </>;
}

function PlanView({ kind }) {
  const [plan, setPlan] = useState(null);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setPlan(null);
    setFailure('');
    request('/api/plans?kind=' + kind, { signal: controller.signal, cache: 'no-store' })
      .then(setPlan)
      .catch(error => { if (!controller.signal.aborted) setFailure(error.message); });
    return () => controller.abort();
  }, [kind]);

  if (failure) return <p className="panel empty" role="alert">{failure}</p>;
  if (!plan) return <p className="panel empty">Loading plan…</p>;

  return <>
    <h1>{plan.title}</h1>
    {plan.summary && <p className="plan-summary">{plan.summary}</p>}
    {plan.stats?.length > 0 && <dl className="plan-stats">
      {plan.stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
    </dl>}
    {plan.tables?.map(table => <section className="panel plan-table" key={table.heading}>
      <h2>{table.heading}</h2>
      {table.note && <p className="plan-note">{table.note}</p>}
      <div className="table-scroll">
        <table>
          <thead><tr>{table.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{table.rows.map((row, index) => <tr key={index}>
            {row.map((cell, position) => position === 0
              ? <th key={position} scope="row">{cell}</th>
              : <td key={position} data-label={table.columns[position]}>{cell}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </section>)}
    {plan.sections?.length > 0 && <div className="plan-sections">
      {plan.sections.map(section => <section className="panel" key={section.heading}>
        <h2>{section.heading}</h2>
        <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>
      </section>)}
    </div>}
  </>;
}

export default function WorkoutLog() {
  const [view, setView] = useState('log');
  const [date, setDate] = useState('');
  const [entries, setEntries] = useState([]);
  const [exercise, setExercise] = useState('');
  const [sets, setSets] = useState([emptySet()]);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function refresh(signal) {
    setLoading(true);
    setLoadError('');
    try {
      setEntries(await request('/api/workouts', { signal, cache: 'no-store' }));
    } catch (failure) {
      if (!signal?.aborted) setLoadError(failure.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setDate(localDate());
    refresh(controller.signal);
    return () => controller.abort();
  }, []);

  function resetForm() {
    setEditing(null);
    setExercise('');
    setSets([emptySet()]);
  }

  function changeSet(index, field, value) {
    setSets(current => current.map((set, position) =>
      position === index ? { ...set, [field]: value } : set));
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !date || loading) return;
    setMessage('');
    setError('');
    setBusy(true);
    // Reuse the spelling already in the log so "leg curl" and "Leg Curl" stay one exercise.
    const typed = exercise.trim().replace(/\s+/g, ' ');
    const logged = entries.find(entry => entry.id !== editing && exerciseKey(entry.exercise) === exerciseKey(typed));
    try {
      const saved = await request('/api/workouts', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editing, date, exercise: logged?.exercise ?? typed,
          sets: sets.map(set => ({ reps: Number(set.reps), weight: Number(set.weight) }))
        })
      });
      setEntries(items => editing ? items.map(item => item.id === editing ? saved : item) : [...items, saved]);
      resetForm();
      setMessage(saved.exercise + ' saved.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function edit(entry) {
    setRemoving(null);
    setEditing(entry.id);
    setExercise(entry.exercise);
    setSets(entry.sets.map(set => ({ reps: String(set.reps), weight: String(set.weight) })));
    setMessage('');
    setError('');
    document.getElementById('exercise-name').focus();
  }

  async function remove(entry) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await request('/api/workouts?id=' + encodeURIComponent(entry.id), { method: 'DELETE' });
      setEntries(items => items.filter(item => item.id !== entry.id));
      if (editing === entry.id) resetForm();
      setRemoving(null);
      setMessage(entry.exercise + ' removed.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  const dailyEntries = entries.filter(entry => entry.date === date);
  const exerciseNames = [...new Map(entries.map(entry => [exerciseKey(entry.exercise), entry.exercise])).values()];
  const recommendations = weightIncreaseRecommendations(entries);
  const formRecommendation = recommendations.find(item => item.key === exerciseKey(exercise.trim().replace(/\s+/g, ' ')));

  return <>
    <header className="top shell">
      <span className="wordmark">Workout Log</span>
      <nav aria-label="Main navigation">
        <button type="button" aria-current={view === 'log' ? 'page' : undefined} onClick={() => setView('log')}>Daily log</button>
        <button type="button" aria-current={view === 'progress' ? 'page' : undefined} onClick={() => setView('progress')}>Progress</button>
        <button type="button" aria-current={view === 'workout' ? 'page' : undefined} onClick={() => setView('workout')}>Workout plan</button>
        <button type="button" aria-current={view === 'diet' ? 'page' : undefined} onClick={() => setView('diet')}>Diet plan</button>
      </nav>
    </header>
    <main className="shell">
      {view !== 'workout' && view !== 'diet' && loadError && <div className="notice" role="alert">{loadError}
        <button type="button" className="text-button" disabled={busy} onClick={() => refresh()}>Retry</button>
      </div>}
      {view === 'workout' || view === 'diet' ? <PlanView kind={view} /> : view === 'progress' ? <Progress entries={entries} loading={loading} recommendations={recommendations} /> : <>
        <div className="daily-header">
          <div>
            {date && <p className="day-label">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}
            <h1>Workout log</h1>
          </div>
          <label className="date-picker">Workout date<input type="date" value={date} disabled={busy || !date} onInput={event => {
            if (!event.target.value) return;
            setDate(event.target.value);
            setRemoving(null);
            setMessage('');
            setError('');
            resetForm();
          }} /></label>
        </div>
        {recommendations.length > 0 && <section className="panel recommendations" aria-labelledby="recommendations-heading">
          <h2 id="recommendations-heading">Ready to progress</h2>
          <p className="recommendations-note">3+ sessions in a row at the same weight and rep step (3, 5 or 7 reps). Move up only if the last set had 1–2 good reps left; otherwise repeat the step.</p>
          <ul>{recommendations.map(item => <li key={item.key}>
            <strong>{item.name}</strong> · {item.sessions} sessions at {item.weight} kg × {item.step}+ → <strong>{nextStepText(item)}</strong>
          </li>)}</ul>
        </section>}
        <div className="daily-layout">
          <section className="panel" aria-labelledby="log-heading">
            <h2 id="log-heading">{editing ? 'Edit exercise' : 'Log an exercise'}</h2>
            <form onSubmit={save}>
              <fieldset disabled={busy}>
                <label htmlFor="exercise-name">Exercise</label>
                <ExerciseInput value={exercise} names={exerciseNames} onChange={setExercise} />
                {!editing && <IncreaseHint recommendation={formRecommendation} />}
                <div className="set-grid set-head" aria-hidden="true"><span>Set</span><span>Reps</span><span>Weight (kg)</span><span /></div>
                {sets.map((set, index) => <div className="set-grid set-line" key={index}>
                  <span aria-hidden="true">{index + 1}</span>
                  <input type="number" min="1" step="1" required aria-label={'Reps for set ' + (index + 1)}
                    value={set.reps} onChange={event => changeSet(index, 'reps', event.target.value)} />
                  <input type="number" min="0" max="100000" step="any" required aria-label={'Weight in kilograms for set ' + (index + 1)}
                    value={set.weight} onChange={event => changeSet(index, 'weight', event.target.value)} />
                  <button type="button" className="remove-set" disabled={sets.length === 1} aria-label={'Remove set ' + (index + 1)}
                    onClick={() => setSets(current => current.filter((_, position) => position !== index))}>×</button>
                </div>)}
                <button type="button" className="text-button add" disabled={sets.length >= 100}
                  onClick={() => setSets(current => [...current, emptySet()])}>+ Add set</button>
                <button className="primary" type="submit" disabled={!date || loading || Boolean(loadError)}>
                  {busy ? 'Working…' : editing ? 'Save changes' : 'Save exercise'}
                </button>
                {editing && <button type="button" className="text-button cancel" onClick={resetForm}>Cancel edit</button>}
              </fieldset>
            </form>
            {error && <p role="alert" className="error">{error}</p>}
            {message && <p role="status" className="status">{message}</p>}
          </section>
          <section className="panel day-exercises" aria-labelledby="day-heading">
            <h2 id="day-heading">Exercises for this day</h2>
            {!dailyEntries.length && <p className="empty">{loading ? 'Loading workouts…' : 'No exercises logged for this day.'}</p>}
            {dailyEntries.map(entry => <article key={entry.id} className="daily-entry">
              <h3>{entry.exercise}</h3>
              <SetSummary sets={entry.sets} />
              {removing === entry.id ? <div className="entry-actions">
                <span>Remove this exercise?</span>
                <button type="button" className="text-button danger" disabled={busy} onClick={() => remove(entry)}>Remove</button>
                <button type="button" className="text-button" disabled={busy} onClick={() => setRemoving(null)}>Cancel</button>
              </div> : <div className="entry-actions">
                <button type="button" className="text-button" disabled={busy} onClick={() => edit(entry)}>Edit</button>
                <button type="button" className="text-button danger" disabled={busy} onClick={() => setRemoving(entry.id)}>Remove</button>
              </div>}
            </article>)}
          </section>
        </div>
      </>}
    </main>
  </>;
}
