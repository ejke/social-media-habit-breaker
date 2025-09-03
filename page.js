const storage = chrome.storage.local;
const DAY_MS = 24 * 60 * 60 * 1000;

function getStartOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Removed unused helpers getStartOfWeek / getStartOfMonth

async function readLogs() {
  const { urgeLogs = [] } = await storage.get('urgeLogs');
  return urgeLogs;
}

async function writeLogs(logs) {
  await storage.set({ urgeLogs: logs });
}

async function addLog() {
  const logs = await readLogs();
  const now = Date.now();
  logs.push({ ts: now });
  await writeLogs(logs);
  return logs;
}

function formatRelative(ts) {
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const diffMs = ts - Date.now();
  const mins = Math.round(diffMs / 60000);
  if (Math.abs(mins) < 60) return rtf.format(mins, 'minute');
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  const days = Math.round(hours / 24);
  return rtf.format(days, 'day');
}

function interpolateColor(colors, t) {
  const n = colors.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n));
  const localT = t * n - i;
  const c1 = colors[i];
  const c2 = colors[i + 1];
  const mix = (a, b) => Math.round(a + (b - a) * localT);
  return `rgb(${mix(c1[0], c2[0])}, ${mix(c1[1], c2[1])}, ${mix(c1[2], c2[2])})`;
}

function computeStats(logs) {
  const now = Date.now();
  const startToday = getStartOfDay(now);
  // Rolling windows matching UI copy
  const startWeek = startToday - 6 * DAY_MS;   // last 7 days including today
  const startMonth = startToday - 29 * DAY_MS; // last 30 days including today

  const counts = { today: 0, week: 0, month: 0, all: logs.length };
  for (const { ts } of logs) {
    if (ts >= startToday) counts.today++;
    if (ts >= startWeek) counts.week++;
    if (ts >= startMonth) counts.month++;
  }

  // Last 7 days sparkline data
  const days = Array.from({ length: 7 }, (_, i) => startToday - (6 - i) * DAY_MS);
  const perDay = days.map((start, idx) => {
    const end = idx === days.length - 1 ? now : days[idx + 1];
    return logs.filter(l => l.ts >= start && l.ts < end).length;
  });

  const last = logs[logs.length - 1]?.ts ?? null;

  return { counts, perDay, days, last };
}

function formatDayTooltip(ts, count) {
  const d = new Date(ts);
  const weekday = d.toLocaleDateString(undefined, { weekday: 'short' });
  const month = d.toLocaleDateString(undefined, { month: 'short' });
  const day = d.getDate();
  return `${weekday}, ${month} ${day}: ${count}`;
}

function renderSpark(container, values, days) {
  container.innerHTML = '';
  const max = Math.max(1, ...values);
  values.forEach((v, i) => {
    const bar = document.createElement('div');
    bar.className = 'spark-bar';
    bar.style.height = `${(v / max) * 100}%`;
    bar.style.minHeight = '6px'; // keep zero days visible
    const color = interpolateColor(
      [
        [29, 161, 242], // Twitter blue
        [88, 81, 219],  // Instagram gradient start-ish
        [255, 64, 64],  // YouTube red
      ],
      v / max
    );
    bar.style.background = color;
    if (Array.isArray(days) && days[i] != null) {
      bar.title = formatDayTooltip(days[i], v);
      bar.setAttribute('aria-label', bar.title);
      bar.setAttribute('role', 'img');
    } else {
      bar.title = `${v}`;
    }
    container.appendChild(bar);
  });
}

function renderRecent(listEl, logs) {
  listEl.innerHTML = '';
  const recent = logs.slice(-10).reverse();
  if (recent.length === 0) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = 'No logs yet';
    listEl.appendChild(li);
    return;
  }
  for (const { ts } of recent) {
    const li = document.createElement('li');
    const d = new Date(ts);
    const left = document.createElement('span');
    left.textContent = d.toLocaleString();
    const right = document.createElement('span');
    right.className = 'relative';
    right.textContent = formatRelative(ts);
    li.appendChild(left);
    li.appendChild(right);
    listEl.appendChild(li);
  }
}

async function refresh() {
  const logs = await readLogs();
  const { counts, perDay, days, last } = computeStats(logs);
  document.getElementById('todayCount').textContent = String(counts.today);
  document.getElementById('weekCount').textContent = String(counts.week);
  document.getElementById('monthCount').textContent = String(counts.month);
  document.getElementById('allCount').textContent = String(counts.all);
  renderSpark(document.getElementById('spark'), perDay, days);
  renderRecent(document.getElementById('recentList'), logs);
  document.getElementById('lastLogged').textContent = last
    ? `Last logged ${formatRelative(last)} (${new Date(last).toLocaleString()})`
    : 'No logs yet';
}

async function exportData() {
  const logs = await readLogs();
  const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'urge-logs.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function clearData() {
  const ok = confirm('Clear all logs? This cannot be undone.');
  if (!ok) return;
  await writeLogs([]);
  await refresh();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('logButton').addEventListener('click', async () => {
    await addLog();
    await refresh();
  });
  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('clearBtn').addEventListener('click', clearData);
  refresh();
});

