import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)),
  );
import { ranked, series, source, stageComparison } from "../web/model.mjs";
test("all annual figures match the report totals, without duplicate firms", () => {
  const data = read("reports");
  for (const ed of Object.values(data)) {
    assert.equal(new Set(ed.rows.map((r) => r[0])).size, ed.rows.length);
    assert.ok(ed.rows.some((r) => r[0] === "B2B Bank"));
    assert.deepEqual(
      ed.total,
      ed.total.map((_, i) => ed.rows.reduce((v, r) => v + r[i + 2], 0)),
    );
    for (const r of ed.rows)
      assert.match(source(ed, r), /^https:\/\/www.obsi.ca\/.+#page=\d+$/);
  }
  const [r] = ranked(data[2025].rows, "RBC", 1, read("settings").aliases);
  assert.deepEqual(r.slice(2), [1377, 1172, 846, 198]);
  assert.equal(series(data, r[0])[0][1], null);
});
test("a new firm can be searched by an alias", () =>
  assert.equal(
    ranked([["Épargne", 1, 2, 3, 1, 1]], "NEW", 1, { Épargne: "new bank" })
      .length,
    1,
  ));

test("quarterly totals reconcile and issuer IDs stay distinct", () => {
  const { rows } = read("quarters");
  assert.equal(rows.length, 8);
  for (const [, b, i, t] of rows) assert.equal(b + i, t);
  const ids = Object.values(read("settings").filings).map((x) => x[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^\d{10}$/);
});

test("stage comparisons retain source pages and break at a change of definition", () => {
  const [latest, earlier] = stageComparison(read("reports"), ["Royal Bank of Canada", "Bank of Montreal"]);
  assert.equal(latest.year, "2025");
  assert.deepEqual(latest.stages.map(s => s.values[0].count), [1377, 1172, 846, 198]);
  assert.ok(latest.stages.every(s => s.values[0].change === null));
  assert.ok(earlier.stages.every(s => s.values[0] === null));
  assert.match(latest.stages[1].values[1].url, /#page=35$/);
  assert.equal(latest.stages[1].values[1].change, 617 - 879);
  assert.equal(latest.stages[2].values[1].change, null);
  assert.equal(latest.stages[2].changed, true);
  assert.equal(earlier.stages[2].values[1].change, 1348 - 697);
});
test("new firms and literal zeros survive, and missing editions do not bridge", () => {
  const ed = n => ({rows:[["Example", 8, n, 0, 0, 0]],url:"https://example.com"});
  const [a, b] = stageComparison({2026:ed(2), 2028:ed(0), 2029:ed(9)}, ["Example"]);
  assert.equal(a.stages[0].values[0].change, 9);
  assert.equal(a.stages[1].values[0].change, 0);
  assert.equal(b.stages[0].values[0].change, null);
});
