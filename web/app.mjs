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
import { fields, matches, ranked, series, source } from "./model.mjs";
async function main() {
  const [reports, cases, cfg] = await Promise.all(
    ["reports", "cases", "settings"].map(read),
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
  function draw() {
    const year = $("year").value,
      ed = reports[year],
      m = +$("metric").value,
      rows = ranked(ed.rows, $("search").value, m, cfg.aliases);
    const all = ranked(ed.rows, "", m, cfg.aliases);
    if (!rows.some((r) => r[0] === firm)) firm = rows[0]?.[0] || "";
    const r = rows.find((r) => r[0] === firm),
      detail = $("detail");
    $("ranking").textContent = fields[m] + " · " + year;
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
      el("h3", fields[m] + " by report year"),
    );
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
    search: $("search").value,
    topic: $("topic").value,
  }));
}
main().catch(fail);
