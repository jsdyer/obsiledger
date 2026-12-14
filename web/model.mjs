export const fields = [
  "Complaints received",
  "Cases opened",
  "Final recommendations¹",
  "Resolved to complainant satisfaction",
];
export const key = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}|['’]/gu, "")
    .toLowerCase()
    .trim();
export function matches(s, q) {
  return key(q)
    .split(/\s+/)
    .every((w) => key(s).includes(w));
}
export function ranked(rows, q, m, aliases) {
  return rows
    .filter(([n]) => matches(n + " " + (aliases[n] || ""), q))
    .sort((a, b) => b[m + 2] - a[m + 2] || a[0].localeCompare(b[0]));
}
export const series = (reports, name) =>
  Object.entries(reports).map(([year, ed]) => [
    year,
    ed.rows.find((r) => key(r[0]) === key(name)) || null,
  ]);
export const source = (ed, r) => ed.url + "#page=" + r[1];

// Difference within a single printed firm and stage. A gap in coverage
// cannot be filled by substituting either zero or an older observation.
export function stageComparison(reports, firms) {
  const lookup = Object.fromEntries(Object.entries(reports).map(([year, ed]) =>
    [year, new Map(ed.rows.map(row => [row[0], row]))],
  ));
  return Object.keys(reports).sort((a, b) => b - a).map(year => {
    const previous = lookup[year - 1];
    const stages = fields.map((field, stage) => {
      const changed = stage === 2 && year === "2025";
      const name = stage === 2
        ? (+year >= 2025 ? "Closed cases" : "Final recommendations")
        : field;
      const values = firms.map(firm => {
        const row = lookup[year].get(firm);
        if (!row) return null;
        const count = row[stage + 2], prior = previous?.get(firm)?.[stage + 2];
        return {
          count,
          url: source(reports[year], row),
          page: row[1],
          change: prior == null || changed ? null : count - prior,
        };
      });
      return { name, changed, values };
    });
    return { year, stages };
  });
}
