// The contribution calendar the public sees on the profile, and the figures drawn from it.
//
// It is read from the public profile page, not the API, on purpose: every contribution
// here is in a private repository, and the API counts those only for a token that can see
// them. The page shows exactly what a visitor sees. If the page cannot be read, the API
// (GITHUB_TOKEN) is the fallback.

async function fromPage(login) {
  const res = await fetch(`https://github.com/users/${login}/contributions`, {
    headers: { 'User-Agent': 'profile-hero', Accept: 'text/html' },
  });
  if (!res.ok) throw new Error(`the calendar page answered ${res.status}`);
  const html = await res.text();
  const ids = new Map();
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const id = /\bid="([^"]+)"/.exec(m[0])?.[1];
    if (id) ids.set(id, m[1]);
  }
  const days = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = ids.get(m[1]);
    if (!date) continue;
    const said = m[2].trim();
    const n = /^(\d[\d,]*) contributions? on/.exec(said);
    if (n) days.set(date, Number(n[1].replace(/,/g, '')));
    else if (/^No contributions on/.test(said)) days.set(date, 0);
  }
  return [...days].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
}

async function fromApi(login) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('no GITHUB_TOKEN for the API fallback');
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-hero' },
    body: JSON.stringify({
      query:
        'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}',
      variables: { login },
    }),
  });
  const json = await res.json();
  const weeks = json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks) throw new Error(`the API answered without a calendar: ${JSON.stringify(json?.errors ?? json).slice(0, 200)}`);
  return weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
}

export async function calendar(login) {
  try {
    const days = await fromPage(login);
    if (days.length >= 300) return { days, source: 'page' };
    console.warn(`the page gave only ${days.length} days; trying the API`);
  } catch (error) {
    console.warn(`could not read the page (${error.message}); trying the API`);
  }
  const days = await fromApi(login);
  if (days.length < 300) throw new Error(`only ${days.length} days came back — not drawing a year from that`);
  return { days, source: 'api' };
}

export function figures(days) {
  const total = days.reduce((s, d) => s + d.count, 0);
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  /* A day with nothing yet has not broken the streak until it is over. */
  const last = days.at(-1);
  let current = 0;
  for (let i = days.length - 1 - (last.count === 0 ? 1 : 0); i >= 0 && days[i].count > 0; i--) current++;
  return { total, longest, current, last: last.date };
}
