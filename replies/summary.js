/** Turns the raw events into what the owner reads. A person is a link, however often it is opened. */
export function summary(events, list) {
  const byLink = new Map();
  events.filter((e) => e.type !== 'reply').forEach((e) => {
    const p = byLink.get(e.link) || { names: new Map(), link: e.link, first: e.at, ids: new Set(), finished: false };
    p.ids.add(e.visit);
    p.names.set(e.name, Math.min(e.at || Infinity, p.names.get(e.name) ?? Infinity));
    if (e.type === 'end') p.finished = true;
    if (e.at && (!p.first || e.at < p.first)) p.first = e.at;
    byLink.set(e.link, p);
  });
  // Someone with two names shows the one picked first, then the other if it was opened too.
  const people = [...byLink.values()].map((p) => ({ ...p, name: [...p.names].sort((a, b) => a[1] - b[1]).map(([n]) => n).join(' ثم '), visits: p.ids.size })).sort((a, b) => (b.first || 0) - (a.first || 0));
  const seen = new Set([...people.map((p) => p.link), ...events.map((e) => e.link)]);
  return {
    replies: events.filter((e) => e.type === 'reply'),
    people,
    finished: people.filter((p) => p.finished).length,
    waiting: list.filter((p) => !seen.has(p.link)).map((p) => p.name),
  };
}
