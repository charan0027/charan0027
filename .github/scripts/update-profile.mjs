#!/usr/bin/env node
// Refreshes the live parts of the profile README.
//
//   assets/stats-{dark,light}.svg  stats card: 12-month contribution calendar, public repos, languages
//   README  STATS block            the card's <picture>, with alt text and a cache-busting version
//   README  ACTIVITY block         latest public pushes, pull requests, releases and new repos
//   README  UPDATED block          date of the last real change
//
// No dependencies; needs Node 20+. In GitHub Actions it reads GITHUB_TOKEN and uses the GraphQL API.
// Without a token it falls back to public pages, so it also runs on your machine:
//   node .github/scripts/update-profile.mjs --dry-run

import { readFile, writeFile, appendFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, esc, n, mono, svgDoc } from './theme.mjs';

// ------------------------------------------------------------------ settings

const USER = process.env.PROFILE_USER || process.env.GITHUB_REPOSITORY_OWNER || 'charan0027';
const BRANCH = process.env.PROFILE_BRANCH || 'main';
const TIME_ZONE = 'Asia/Singapore'; // dates in the activity feed and the footer

const ACTIVITY = {
  max: 5, // lines in the feed
  perRepo: 2, // per repo, unless nothing else is left to show
  hide: [`${USER}/${USER}`], // this repo commits to itself every few hours
  empty:
    'Quiet on public repos right now: PlanTrue and Hushnote are being built in private. New public commits, PRs and releases show up here automatically.',
};

const STATS = {
  quiet: 'QUIET ON PUBLIC REPOS · CURRENT WORK IS PRIVATE', // chart caption when the last 12 months are empty
  languages: {
    max: 3,
    minBytes: 50_000, // the panel stays hidden until there is enough public code for the split to mean something
    hide: ['HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Stylus', 'Jupyter Notebook', 'TeX', 'Roff', 'Dockerfile', 'Makefile', 'CMake', 'Procfile'],
    skipRepos: [`${USER}/${USER}`], // this repo's own scripts are tooling, not public work
  },
};

const KEEPALIVE_DAYS = 50; // GitHub pauses scheduled workflows after 60 days without a commit

// ------------------------------------------------------------------ plumbing

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.PROFILE_ROOT || join(HERE, '..', '..');
const FIGURES = JSON.parse(await readFile(join(HERE, 'figures.json'), 'utf8'));
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const DRY_RUN = process.argv.includes('--dry-run');
const RAW = `https://raw.githubusercontent.com/${USER}/${USER}/${BRANCH}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const report = [];
const log = (msg) => { report.push(msg); console.log(msg); };
const warn = (msg) => { report.push(`⚠️ ${msg}`); console.log(process.env.GITHUB_ACTIONS ? `::warning::${msg}` : `warning: ${msg}`); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, { headers = {}, ...init } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { 'User-Agent': 'profile-readme-updater', ...headers }, signal: AbortSignal.timeout(20_000) });
      if (res.ok) return res;
      throw Object.assign(new Error(`HTTP ${res.status} from ${url.split('?')[0]}`), { retry: res.status >= 500 || res.status === 429 });
    } catch (err) {
      if (err.retry === false || attempt === 3) throw err; // network errors and timeouts get another try
      await sleep(2000 * attempt);
    }
  }
}

const API_HEADERS = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }),
};
// Paths only, so the token never leaves api.github.com.
const rest = async (path) => (await request(`https://api.github.com${path}`, { headers: API_HEADERS })).json();

async function graphql(query, variables) {
  const res = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...API_HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = await res.json();
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '));
  return data;
}

function git(...args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function setBlock(text, name, body) {
  const block = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!block.test(text)) {
    warn(`README has no ${name}:START / ${name}:END markers, so that block was skipped.`);
    return text;
  }
  return text.replace(block, (_, start, end) => `${start}\n${body}\n${end}`);
}

const num = (v) => v.toLocaleString('en-US');
const pct = (share) => (share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`);

function localDate(when) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(when));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { y: get('year'), m: get('month'), d: get('day') };
}
const dayMonth = (when) => { const { m, d } = localDate(when); return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]}`; };
const calendarDay = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// Commit messages, titles and descriptions: one line, trimmed, safe inside Markdown and HTML.
function md(text, max = 72) {
  let s = String(text ?? '').split('\n')[0].replace(/\s+/g, ' ').trim();
  if (s.length > max) s = `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\\`*_[\]|~]/g, '\\$&');
}

// ------------------------------------------------------------------ data

const PROFILE_QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      restrictedContributionsCount
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        nameWithOwner
        description
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      }
    }
  }
}`;

async function profileFromGraphQL() {
  const { user } = await graphql(PROFILE_QUERY, { login: USER });
  if (!user) throw new Error(`no GitHub user named ${USER}`);
  const { contributionCalendar, restrictedContributionsCount } = user.contributionsCollection;
  return {
    source: 'GraphQL API',
    days: contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
    restricted: restrictedContributionsCount,
    repoCount: user.repositories.totalCount,
    repos: user.repositories.nodes.map((r) => ({
      name: r.nameWithOwner,
      description: r.description,
      languages: Object.fromEntries(r.languages.edges.map((e) => [e.node.name, e.size])),
    })),
  };
}

async function profileFromPublicPages() {
  const [repos, days] = await Promise.all([reposFromRest(), calendarFromPage()]);
  return { source: 'public pages', days, restricted: 0, repoCount: repos.length, repos };
}

async function reposFromRest() {
  const own = (await rest(`/users/${USER}/repos?type=owner&sort=pushed&per_page=100`)).filter((r) => !r.fork);
  const languages = await Promise.all(own.map((r) => rest(`/repos/${r.full_name}/languages`).catch(() => ({}))));
  return own.map((r, i) => ({ name: r.full_name, description: r.description, languages: languages[i] }));
}

// The public contribution graph: one <td data-date> per day, its count in a matching <tool-tip>.
async function calendarFromPage() {
  const html = await (await request(`https://github.com/users/${USER}/contributions`)).text();
  const tips = new Map([...html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)].map((m) => [m[1], m[2]]));
  const days = [...html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)].map((m) => {
    const tip = tips.get(/\bid="([^"]+)"/.exec(m[0])?.[1]) ?? '';
    return { date: m[1], count: Number(/^\s*([\d,]+) contributions?/.exec(tip)?.[1].replace(/,/g, '') ?? 0) };
  });
  if (days.length < 300) throw new Error('the contribution graph markup was not recognised');
  return days;
}

function summarize(profile) {
  const days = [...profile.days].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = []; // Sunday-start weeks, like GitHub's own graph
  for (const { date, count } of days) {
    const t = Date.parse(`${date}T00:00:00Z`);
    const start = new Date(t - new Date(t).getUTCDay() * 864e5).toISOString().slice(0, 10);
    if (weeks.at(-1)?.start !== start) weeks.push({ start, count: 0 });
    weeks.at(-1).count += count;
  }
  const hidden = new Set(STATS.languages.hide);
  const skipped = new Set(STATS.languages.skipRepos.map((r) => r.toLowerCase()));
  const bytes = new Map();
  for (const repo of profile.repos) {
    if (skipped.has(repo.name.toLowerCase())) continue;
    for (const [lang, size] of Object.entries(repo.languages ?? {})) if (!hidden.has(lang)) bytes.set(lang, (bytes.get(lang) ?? 0) + size);
  }
  const code = [...bytes.values()].reduce((a, b) => a + b, 0);
  return {
    weeks,
    total: days.reduce((sum, d) => sum + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
    restricted: profile.restricted,
    repoCount: profile.repoCount,
    languages: code < STATS.languages.minBytes ? [] : [...bytes]
      .sort((a, b) => b[1] - a[1])
      .slice(0, STATS.languages.max)
      .map(([name, size]) => ({ name, share: size / code })),
  };
}

function describe(s) {
  const out = [];
  if (s.total) {
    const busiest = s.weeks.reduce((a, w) => (w.count >= a.count ? w : a));
    out.push(`${num(s.total)} ${s.total === 1 ? 'contribution' : 'contributions'} in the last 12 months, on ${num(s.activeDays)} ${s.activeDays === 1 ? 'day' : 'days'}` +
      `${s.restricted ? `, including ${num(s.restricted)} in private repositories` : ''}. Busiest week: ${calendarDay(busiest.start)}, with ${num(busiest.count)}.`);
  } else {
    out.push('No public contributions in the last 12 months.');
  }
  out.push(`${num(s.repoCount)} public ${s.repoCount === 1 ? 'repository' : 'repositories'}.`);
  if (s.languages.length) out.push(`Languages in public code: ${s.languages.map((l) => `${l.name} ${pct(l.share)}`).join(', ')}.`);
  return out.join(' ');
}

// ------------------------------------------------------------------ stats card

const W = 1200, H = 306, BASE = 272, BAR_MAX = 78;

// Numbers are set from Charter outlines (figures.json), so they look the same on every device.
function figures(text, x, y, size, fill) {
  let advance = 0;
  const glyphs = [...text].map((ch) => {
    const g = FIGURES.glyphs[ch];
    if (!g) return '';
    const path = `<path${advance ? ` transform="translate(${n(advance)})"` : ''} d="${g.d}"/>`;
    advance += g.adv;
    return path;
  });
  return `<g fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${Number((size / FIGURES.unitsPerEm).toFixed(4))})">${glyphs.join('')}</g>`;
}

// Index of the month whose first day falls in the week starting on `start`, or -1.
function monthStarting(start) {
  const t = Date.parse(`${start}T00:00:00Z`);
  for (let i = 0; i < 7; i++) {
    const day = new Date(t + i * 864e5);
    if (day.getUTCDate() === 1) return { month: day.getUTCMonth(), year: day.getUTCFullYear() };
  }
  return null;
}

function card(t, s) {
  const out = [mono(0, 26, 'ON GITHUB · LAST 12 MONTHS', { size: 16, fill: t.ink2, ls: 2.2 })];

  // Headline numbers. A zero is set in the faintest ink rather than hidden.
  const headline = [
    [s.total, s.total === 1 ? 'CONTRIBUTION' : 'CONTRIBUTIONS', s.restricted ? `INCL. ${num(s.restricted)} IN PRIVATE REPOS` : ''],
    [s.activeDays, s.activeDays === 1 ? 'ACTIVE DAY' : 'ACTIVE DAYS'],
    [s.repoCount, s.repoCount === 1 ? 'PUBLIC REPO' : 'PUBLIC REPOS'],
  ];
  headline.forEach(([value, label, note], i) => {
    const x = i * 280;
    out.push(figures(num(value), x - 3, 112, 64, value ? t.ink : t.ink3));
    out.push(mono(x, 146, label, { size: 16, fill: t.ink2, ls: 1.8 }));
    if (note) out.push(mono(x, 170, note, { size: 14, fill: t.ink3, ls: 1.4 }));
  });

  // Language split, once there is enough public code.
  if (s.languages.length) {
    const x0 = 840, from = 972, to = W - 58;
    s.languages.forEach((l, i) => {
      const y = 70 + i * 24;
      out.push(mono(x0, y, l.name.toUpperCase().slice(0, 12), { size: 14.5, fill: t.ink2, ls: 1.2 }));
      out.push(`<rect x="${from}" y="${y - 8}" width="${to - from}" height="6" fill="${t.rule}"/>`);
      out.push(`<rect x="${from}" y="${y - 8}" width="${n(Math.max(2, (to - from) * l.share))}" height="6" fill="${t.ink2}"/>`);
      out.push(mono(W, y, pct(l.share), { size: 14.5, fill: t.ink3, anchor: 'end' }));
    });
    out.push(mono(x0, 146, 'LANGUAGES · PUBLIC CODE', { size: 16, fill: t.ink2, ls: 1.8 }));
  }

  // Weekly bars on a ruled axis. Heights use a square-root scale so quiet weeks still show.
  // The current week is the accent, like the NOW station in the hero.
  const count = s.weeks.length, pitch = W / count, bw = Math.min(14, pitch * 0.62);
  const peak = Math.max(0, ...s.weeks.map((w) => w.count));
  const peakAt = peak ? s.weeks.findLastIndex((w) => w.count === peak) : -1;
  const minor = [], major = [], bars = [], labels = [];
  s.weeks.forEach((w, i) => {
    const cx = i * pitch + pitch / 2, x = cx - bw / 2, now = i === count - 1;
    const month = monthStarting(w.start);
    (month ? major : minor).push(`M${n(cx)} ${BASE + 3}v${month ? 7 : 4}`);
    if (month && cx < W - 80) {
      const name = MONTHS[month.month].toUpperCase();
      labels.push(mono(x, BASE + 30, month.month === 0 ? `${name} ’${String(month.year).slice(2)}` : name, { size: 14, fill: t.ink3, ls: 1.4 }));
    }
    if (w.count) {
      const h = Math.max(3, BAR_MAX * Math.sqrt(w.count / peak));
      bars.push(`<rect x="${n(x)}" y="${n(BASE - h)}" width="${n(bw)}" height="${n(h)}" fill="${now ? t.accent : t.ink2}"/>`);
      if (i === peakAt) {
        const anchor = cx > W - 24 ? 'end' : cx < 24 ? 'start' : 'middle';
        labels.push(mono(anchor === 'end' ? W : anchor === 'start' ? 0 : cx, BASE - h - 9, num(peak), { size: 14, fill: now ? t.accent : t.ink2, anchor }));
      }
    } else if (now) {
      bars.push(`<rect x="${n(x)}" y="${BASE - 3}" width="${n(bw)}" height="3" fill="${t.accent}"/>`);
    }
  });
  out.push(`<path d="M0 ${BASE}H${W}" stroke="${t.rule}" stroke-width="1.5"/>`);
  out.push(`<path d="${minor.join('')}" stroke="${t.rule}" stroke-width="1.5"/>`);
  out.push(`<path d="${major.join('')}" stroke="${t.ink3}" stroke-width="1.5"/>`);
  out.push(...bars, ...labels);
  out.push(mono(W, BASE + 30, 'NOW', { size: 14, fill: t.accent, anchor: 'end', ls: 1.6, weight: 700 }));
  if (!s.total) out.push(mono(W / 2, BASE - 22, STATS.quiet, { size: 15, fill: t.ink3, anchor: 'middle', ls: 2 }));

  // No animation: a chart must read correctly in any snapshot, including its first frame.
  return svgDoc({ w: W, h: H, title: `GitHub activity for ${USER}, last 12 months`, desc: describe(s) }, out.join('\n'));
}

function statsPicture(version, alt) {
  const src = (theme) => `${RAW}/assets/stats-${theme}.svg?v=${version}`;
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${src('dark')}">
  <source media="(prefers-color-scheme: light)" srcset="${src('light')}">
  <img alt="${esc(alt)}" src="${src('light')}" width="100%">
</picture>`;
}

// ------------------------------------------------------------------ activity feed

const sameUser = (login) => (login ?? '').toLowerCase() === USER.toLowerCase();
const isBot = (c) => c.author?.type === 'Bot' || /\[bot\]$/i.test(c.author?.login ?? '') || /\[bot\]$/i.test(c.commit?.author?.name ?? '');
const isMerge = (c) => (c.parents?.length ?? 1) > 1 || /^Merge (pull request|branch|remote-tracking branch) /.test(c.commit?.message ?? '');
const repoLabel = (repo) => (sameUser(repo.split('/')[0]) ? repo.split('/')[1] : repo);
const repoLink = (repo, url = `https://github.com/${repo}`, extra = '') => `**[${md(repoLabel(repo) + extra, 200)}](${url})**`;
const withText = (text) => (text ? ` — ${md(text)}` : '');

async function describePush(item) {
  let commits = [], total = 0;
  try {
    if (/^0*$/.test(item.before ?? '')) {
      commits = [await rest(`/repos/${item.repo}/commits/${item.head}`)];
      total = 1;
    } else {
      const diff = await rest(`/repos/${item.repo}/compare/${item.before}...${item.head}`);
      commits = diff.commits ?? [];
      total = diff.total_commits ?? commits.length;
    }
  } catch {
    // History rewritten or repo gone: say what happened without a message.
  }
  const people = commits.filter((c) => !isBot(c)).reverse(); // newest first
  if (commits.length && !people.length) return null; // only bots pushed
  const pick = people.find((c) => sameUser(c.author?.login) && !isMerge(c)) ?? people.find((c) => !isMerge(c));
  return `${total > 1 ? `Pushed ${num(total)} commits to` : 'Pushed to'} ${repoLink(item.repo)}${withText(pick?.commit?.message)}`;
}

async function describePr(item) {
  let pr = null;
  try {
    const url = new URL(item.api ?? '');
    if (url.host === 'api.github.com') pr = await rest(url.pathname);
  } catch {
    // Fall back to the number alone.
  }
  if (item.action === 'closed' && !pr?.merged) return null; // closed without merging
  const url = pr?.html_url ?? `https://github.com/${item.repo}/pull/${item.number}`;
  return `${item.action === 'opened' ? 'Opened' : 'Merged'} PR ${repoLink(item.repo, url, `#${item.number}`)}${withText(pr?.title)}`;
}

function describeItem(item) {
  switch (item.kind) {
    case 'push': return describePush(item);
    case 'pr': return describePr(item);
    case 'release': {
      const { tag_name: tag, name, html_url: url } = item.release;
      return `Released ${repoLink(item.repo, url, ` ${tag}`)}${withText(name && name !== tag ? name : '')}`;
    }
    case 'create': return `Created ${repoLink(item.repo)}${withText(item.description)}`;
    case 'public': return `Open-sourced ${repoLink(item.repo)}${withText(item.description)}`;
  }
  return null;
}

async function activity(repos) {
  const known = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const hidden = new Set(ACTIVITY.hide.map((r) => r.toLowerCase()));
  const events = [];
  for (let page = 1; page <= 3; page++) {
    const batch = await rest(`/users/${USER}/events/public?per_page=100&page=${page}`);
    events.push(...batch);
    if (batch.length < 100) break;
  }

  // Collapse raw events (newest first) into candidate lines.
  const items = [], pushes = new Map(), prs = new Set();
  for (const e of events) {
    const repo = e.repo?.name ?? '', p = e.payload ?? {}, at = Date.parse(e.created_at);
    if (!repo || hidden.has(repo.toLowerCase())) continue;
    if (sameUser(repo.split('/')[0]) && known.size && !known.has(repo.toLowerCase())) continue; // a fork, or renamed or deleted
    if (e.type === 'PushEvent') {
      const ref = String(p.ref ?? '').replace(/^refs\/heads\//, '');
      if (/^(dependabot|renovate)\/|^gh-pages$/.test(ref)) continue;
      const key = `${repo}|${ref}|${dayMonth(at)}`; // one line per repo, branch and day
      if (pushes.has(key)) pushes.get(key).before = p.before; // an earlier push the same day
      else { const item = { kind: 'push', at, repo, head: p.head, before: p.before }; pushes.set(key, item); items.push(item); }
    } else if (e.type === 'PullRequestEvent' && ['opened', 'merged', 'closed'].includes(p.action)) {
      const number = p.number ?? p.pull_request?.number;
      if (prs.has(`${repo}#${number}`)) continue; // the newest state of each PR wins
      prs.add(`${repo}#${number}`);
      items.push({ kind: 'pr', at, repo, number, action: p.action, api: p.pull_request?.url });
    } else if (e.type === 'ReleaseEvent' && p.action === 'published' && p.release) {
      items.push({ kind: 'release', at, repo, release: p.release });
    } else if (e.type === 'CreateEvent' && p.ref_type === 'repository') {
      items.push({ kind: 'create', at, repo, description: p.description || known.get(repo.toLowerCase())?.description });
    } else if (e.type === 'PublicEvent') {
      items.push({ kind: 'public', at, repo, description: known.get(repo.toLowerCase())?.description });
    }
  }

  // Newest first, at most ACTIVITY.perRepo lines per repo; if that leaves room, the rest fill it.
  const lines = [], shown = new Map(), deferred = [];
  let lookups = 0;
  const take = async (item) => {
    if (lines.length >= ACTIVITY.max || lookups++ >= 15) return;
    const text = await describeItem(item);
    if (!text) return;
    lines.push({ at: item.at, text });
    shown.set(item.repo.toLowerCase(), (shown.get(item.repo.toLowerCase()) ?? 0) + 1);
  };
  for (const item of items) {
    if ((shown.get(item.repo.toLowerCase()) ?? 0) >= ACTIVITY.perRepo) deferred.push(item);
    else await take(item);
  }
  for (const item of deferred) await take(item);
  return lines.sort((a, b) => b.at - a.at).map((l) => `<sub><samp>${dayMonth(l.at)}</samp>&ensp;${l.text}</sub>`);
}

// A small log under the Now list: one line per event, dates in a fixed-width column.
function activityBlock(lines) {
  return ['<sub><samp>LATEST PUBLIC ACTIVITY</samp></sub>', ...(lines.length ? lines : [`<sub>${ACTIVITY.empty}</sub>`])].join('<br>\n');
}

function updatedLine() {
  const { y, m, d } = localDate(Date.now());
  return `<sub><samp>STATS AND ACTIVITY REFRESH EVERY 6 HOURS · LAST CHANGE ${String(d).padStart(2, '0')} ${MONTHS[m - 1].toUpperCase()} ${y}</samp></sub>`;
}

// ------------------------------------------------------------------ run

async function main() {
  const readmePath = join(ROOT, 'README.md');
  const original = await readFile(readmePath, 'utf8');
  let readme = original, profile = null, cardChanged = false, feedOk = false;

  if (TOKEN) {
    try { profile = await profileFromGraphQL(); } catch (err) { warn(`GraphQL API: ${err.message}. Trying public pages instead.`); }
  }
  if (!profile) {
    try { profile = await profileFromPublicPages(); } catch (err) { warn(`Public pages: ${err.message}. The stats card was left as it is.`); }
  }

  if (profile) {
    const s = summarize(profile);
    const svgs = Object.fromEntries(Object.values(THEMES).map((t) => [t.name, card(t, s)]));
    for (const [theme, svg] of Object.entries(svgs)) {
      const file = join(ROOT, 'assets', `stats-${theme}.svg`);
      if ((await readFile(file, 'utf8').catch(() => '')) === svg) continue;
      cardChanged = true;
      if (!DRY_RUN) await writeFile(file, svg);
    }
    const version = createHash('sha1').update(svgs.dark + svgs.light).digest('hex').slice(0, 8);
    readme = setBlock(readme, 'STATS', statsPicture(version, `GitHub activity: ${describe(s)}`));
    log(`Stats card (${profile.source}): ${describe(s)}${cardChanged ? '' : ' Unchanged.'}`);
  }

  try {
    const lines = await activity(profile?.repos ?? []);
    readme = setBlock(readme, 'ACTIVITY', activityBlock(lines));
    feedOk = true;
    log(lines.length ? `Activity feed: ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}.` : 'Activity feed: nothing public in the last 90 days, so it shows the quiet note.');
  } catch (err) {
    warn(`Activity feed: ${err.message}. The feed was left as it is.`);
  }

  // Stamp the footer when anything changed (this run, or the blog step before it). Also stamp it
  // when the repo has gone quiet for KEEPALIVE_DAYS, so the commit keeps the schedule alive.
  const lastCommit = Number(git('log', '-1', '--format=%ct'));
  const quietTooLong = lastCommit > 0 && Date.now() / 1000 - lastCommit > KEEPALIVE_DAYS * 86400;
  if (readme !== original || cardChanged || git('status', '--porcelain', '--', 'README.md', 'assets') || quietTooLong) {
    readme = setBlock(readme, 'UPDATED', updatedLine());
  }

  if (readme === original && !cardChanged) log('README: already up to date.');
  else if (DRY_RUN) {
    const blocks = [...readme.matchAll(/<!-- ([A-Z-]+):START -->\n?([\s\S]*?)\n?<!-- \1:END -->/g)].map(([, name, body]) => `\n[${name}]\n${body.trim() || '(empty)'}`);
    log(`README: would change (dry run, nothing written).${blocks.join('\n')}`);
  }
  else { await writeFile(readmePath, readme); log('README: updated.'); }

  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `### Profile refresh\n\n${report.map((l) => `- ${l}`).join('\n')}\n`);
  if (!profile && !feedOk) process.exitCode = 1; // nothing could be fetched: worth a red run
}

await main();
