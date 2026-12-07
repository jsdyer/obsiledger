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
