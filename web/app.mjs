import {
  $,
  el,
  box,
  link,
  button,
  options,
  read,
  ready,
  fail,
  params,
  num,
  meter,
  download,
} from "./common.mjs";
import { fields, matches, ranked, series, source, stageComparison } from "./model.mjs";
async function main() {
  const [reports, cases, cfg, quarters] = await Promise.all(
    ["reports", "cases", "settings", "quarters"].map(read),
  );
  const years = Object.keys(reports).sort().reverse();
  options($("year"), years, params.get("year") || years[0]);
  options(
    $("metric"),
    fields.map((x, i) => [i, x]),
    params.get("metric") ?? cfg.metric,
  );
  let firm = params.get("firm") || cfg.firm,
    expanded = false,
    limit = 6;
  $("search").value = params.get("search") || "";
  $("topic").value = params.get("topic") || "";
  const names = [
    ...new Set(
      Object.values(reports).flatMap((ed) => ed.rows.map((r) => r[0])),
    ),
  ].sort();
  options($("peer"), names, params.get("peer") || cfg.peer);
  if (["1", "2", "3"].includes(params.get("sector")))
    $("sector").value = params.get("sector");
  function trend() {
    const m = +$("sector").value,
      rows = quarters.rows,
      last = rows.at(-1),
      prev = rows.at(-2),
      year = rows.at(-5);
    $("change").textContent =
      last[0] +
      " had " +
      num(last[m]) +
      " cases opened, compared with " +
      num(prev[m]) +
      " the previous quarter and " +
      num(year[m]) +
      " a year earlier.";
    const max = Math.max(...rows.map((r) => r[m]));
    $("quarters").replaceChildren(
      ...rows.map((r) => {
        const a = link("", quarters.url, "annual");
        a.append(el("b", r[0]), meter(r[m], max), el("span", num(r[m])));
        return a;
      }),
    );
  }
  $("sector").onchange = trend;
  trend();
  $("peer").onchange = draw;
  function compare(m) {
    const peer = $("peer").value,
      node = $("pairs");
    node.replaceChildren();
    if (!firm || firm === peer) {
      $("pair-status").textContent = firm
        ? "Choose a different firm to compare."
        : "Select a firm above to compare.";
      return;
    }
    $("pair-status").textContent = firm + " and " + peer;
    const selectedYear = $("year").value;
    for (const { year, stages } of stageComparison(reports, [firm, peer])) {
      const table = el("table");
      const caption = table.createCaption();
      caption.textContent = year + (year === selectedYear ? " · Selected year" : "");
      const head = table.createTHead().insertRow();
      for (const label of ["Stage", firm, peer]) {
        const th = el("th", label);
        th.scope = "col";
        head.append(th);
      }
      const body = table.createTBody();
      stages.forEach(({ name, changed, values }, i) => {
        const row = body.insertRow();
        if (m === i) row.className = "highlight-stage";
        const title = el("th", name);
        title.scope = "row";
        if (changed) title.append(el("small", "Definition changed"));
        row.append(title);
        for (const value of values) {
          const cell = row.insertCell();
          if (!value) {
            cell.append(el("small", "No row"));
            continue;
          }
          const { count, url, change, page } = value;
          const figure = link(num(count), url);
          figure.title = year + " OBSI report, PDF page " + page;
          cell.append(figure);
          if (change != null) {
            cell.append(el("small", change === 0
              ? "Unchanged"
              : (change > 0 ? "+" : "−") + num(Math.abs(change))));
          }
        }
      });
      const panel = box("div", "pair-year", table);
      if (year === "2025") {
        panel.append(el("p", "Coverage expanded on November 1, 2024. The third row now includes closed cases. Compare other changes with care.", "scope-note"));
      } else if (year === "2024") {
        panel.append(el("p", "Credit unions now appear separately from this banking table.", "scope-note"));
      }
      node.append(panel);
    }
  }
  function draw() {
    const year = $("year").value,
      ed = reports[year],
      m = +$("metric").value,
      rows = ranked(ed.rows, $("search").value, m, cfg.aliases);
    const all = ranked(ed.rows, "", m, cfg.aliases);
    if (!rows.some((r) => r[0] === firm)) firm = rows[0]?.[0] || "";
    compare(m);
    const r = rows.find((r) => r[0] === firm),
      detail = $("detail");
    $("metric").options[2].text = +year >= 2025 ? "Closed cases¹" : fields[2];
    $("ranking").textContent = $("metric").options[m].text + " · " + year;
    $("scope").textContent =
      rows.length +
      " of " +
      ed.rows.length +
      " firms shown. The full table reports " +
      num(ed.total[m]) +
      " in this column. Select a bar for its source.";
    $("firms").replaceChildren(
      ...rows.slice(0, expanded ? undefined : 9).map((row) => {
        const b = button(
          "",
          () => {
            firm = row[0];
            draw();
            if (matchMedia("(max-width:740px)").matches)
              $("detail").scrollIntoView();
            else
              [...$("firms").children]
                .find((x) => x.getAttribute("aria-pressed") === "true")
                ?.focus({ preventScroll: true });
          },
          "bank printable",
        );
        b.setAttribute("aria-pressed", String(row === r));
        b.append(
          el("span", row[0]),
          el("b", num(row[m + 2])),
          meter(row[m + 2], all[0][m + 2]),
        );
        return b;
      }),
    );
    if (
      r &&
      ![...$("firms").children].some(
        (b) => b.getAttribute("aria-pressed") === "true",
      ) &&
      !expanded
    ) {
      expanded = true;
      draw();
      return;
    }
    $("more").hidden = rows.length <= 9;
    $("more").textContent = expanded
      ? "Show fewer"
      : "Show all " + rows.length + " firms";
    if (!r) {
      detail.replaceChildren(
        el("h2", "No matching firm in " + year),
        el(
          "p",
          "Try another year or clear the search. Missing firms have no published row.",
        ),
      );
      return;
    }
    const src = source(ed, r);
    detail.replaceChildren(
      el("div", "OBSI annual report  /  " + year, "eyebrow"),
      el("h2", firm),
      button("Compare all stages with a second firm ↓", () => {
        $("compare").scrollIntoView();
        $("peer").focus({ preventScroll: true });
      }, "plain noprint"),
      box(
        "div",
        "figures",
        ...fields
          .map((label, i) => link("", src, "figure"))
          .map((a, i) => {
            a.append(
              el("strong", num(r[i + 2]), "big"),
              el(
                "span",
                i === 2 && year === "2025" ? "Closed cases¹" : fields[i],
              ),
            );
            return a;
          }),
      ),
      link("View the " + year + " report, PDF page " + r[1] + " ↗", src),
      el(
        "p",
        "¹ OBSI calls this final recommendations made / closed cases in 2025. Each column counts activity during the year. A satisfactory resolution can be non-monetary.",
        "sub gap",
      ),
      el("h3", (m === 2 ? "Final recommendations / closed cases" : fields[m]) + " by report year"),
    );
    if (Object.hasOwn(cfg.filings, firm)) {
      const [symbol, cik] = cfg.filings[firm];
      detail
        .querySelector("h2")
        .after(
          box(
            "div",
            "filings",
            link(
              "Open " + symbol + " in Filing Delta →",
              "/filingdelta/?cik=" + cik + "#workspace",
            ),
            el(
              "p",
              "Compare the bank’s SEC filings and reported figures. Consolidated accounts can include other businesses and countries. Check fiscal dates before comparing years.",
              "sub",
            ),
          ),
        );
    }
    const quote =
      year +
      " OBSI Annual Report, " +
      firm +
      " (PDF p. " +
      r[1] +
      "). " +
      num(r[2]) +
      " complaints received, " +
      num(r[3]) +
      " cases opened, " +
      num(r[4]) +
      (year === "2025" ? " closed cases" : " final recommendations") +
      " and " +
      num(r[5]) +
      " resolved to the satisfaction of the complainant. These are separate annual counts. " +
      src;
    const note = el("p", null, "sub gap");
    note.setAttribute("role", "status");
    const cite = button(
      "Copy citation",
      async () => {
        try {
          await navigator.clipboard.writeText(quote);
          note.textContent = "Citation copied.";
        } catch {
          note.textContent = quote;
        }
      },
      "gap",
    );
    detail
      .querySelector('a[href*="#page="]:not(.figure)')
      .after(box("div", "", cite, note));
    const history = series(reports, firm),
      max = Math.max(...history.map(([, v]) => v?.[m + 2] || 0));
    for (const [y, v] of history) {
      const node = v
        ? link("", source(reports[y], v), "annual")
        : el("div", null, "annual");
      node.append(
        el("b", y),
        meter(v?.[m + 2] || 0, max),
        el("span", v ? num(v[m + 2]) : "No row"),
      );
      detail.append(node);
    }
  }
  function stories() {
    const rows = cases.filter(([label, url]) =>
      matches(
        label + " " + url.split("/").at(-2).replaceAll("-", " "),
        $("topic").value,
      ),
    );
    $("casecount").textContent =
      rows.length +
      " matching examples out of " +
      cases.length +
      ". Each link opens OBSI.";
    $("cases").replaceChildren(
      ...rows
        .slice(0, limit)
        .map(([label, url]) => box("li", "", link(label, url))),
    );
    $("allcases").hidden = rows.length <= limit;
  }
  $("topics").replaceChildren(
    ...[...cfg.topics, "All"].map((t) =>
      button(t, () => {
        $("topic").value = t === "All" ? "" : t;
        limit = 6;
        stories();
      }),
    ),
  );
  $("allcases").onclick = () => {
    limit += 12;
    stories();
  };
  $("topic").oninput = () => {
    limit = 6;
    stories();
  };
  $("more").onclick = () => {
    expanded = !expanded;
    if (!expanded) firm = "";
    draw();
  };
  $("search").oninput = () => {
    expanded = false;
    draw();
  };
  $("year").onchange = $("metric").onchange = draw;
  $("csv").onclick = () =>
    download("obsi-firm-tables.csv", [
      [
        "report_year",
        "firm",
        "received",
        "opened",
        "final_recommendations_or_closed",
        "resolved_to_satisfaction",
        "pdf",
      ],
      ...Object.entries(reports).flatMap(([y, ed]) =>
        ed.rows.map((r) => [y, r[0], ...r.slice(2), source(ed, r)]),
      ),
    ]);
  draw();
  stories();
  ready(() => ({
    year: $("year").value,
    metric: $("metric").value,
    firm,
    peer: $("peer").value,
    sector: $("sector").value,
    search: $("search").value,
    topic: $("topic").value,
  }));
}
main().catch(fail);
