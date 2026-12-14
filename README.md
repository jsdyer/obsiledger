# OBSI Ledger

[Open OBSI Ledger](https://coolcode.ca/obsiledger/) · By Jeffrey Dyer

Compare Canadian bank complaints by firm and year. Follow a number back to the report or find a published case like yours.

<!-- coolcode:guide -->
Choose Royal Bank of Canada in 2025 to distinguish 1,377 complaints received from 1,172 opened cases. Copy a citation with the original PDF page, or search separate OBSI examples by topic. Compare all four stages with a second firm. Signed changes use the same stage in the previous year. Follow a matched ticker into Filing Delta or explore quarterly banking and investment volumes. Missing years have no reported row. On International, compare how cases opened changed at OBSI and the UK ombudsman around Canada’s November 2024 coverage expansion. Check the two reporting windows before using a count.
<!-- /coolcode:guide -->

## Sources and interpretation

The reviewed 2022–2025 [annual reports](https://www.obsi.ca/en/news-publications/annual-reports/) have 192 firm-year rows. Each entry in web/data/reports.json contains the printed firm name, physical PDF page, received, opened, final recommendations (closed cases in 2025) and resolved to satisfaction. Apostrophes and footnote markers are normalized. The sum checks exclude printed subtotals. The CSV includes the original page for every row. Annual counts cover different cohorts. The scope of credit unions changes and the single external complaints body transition affects 2025. Avoid rankings of service quality or success rates.

The separate web/data/cases.json contains short editorial topic descriptions and links to 60 public banking studies. No personal case files or case narratives are republished. For the much larger indexed register use the [official banking case summaries](https://www.obsi.ca/en/case-data-insights/banking-case-summaries/). This independent tool is unaffiliated with OBSI.

Quarterly counts in web/data/quarters.json transcribe page 5 of the linked Q2 2026 report. Keep eight consecutive preliminary quarters from one edition, verify both sectors sum to the printed totals and update the dates on the page when replacing them. These industry totals are independent of the annual firm filter. Filing links in settings.json match the published bank label to its issuer by ticker and SEC CIK. Add the reverse match in Filing Delta when expanding. Subsidiaries stay separate.

## International comparisons

[Explore banking comparisons](https://coolcode.ca/obsiledger/?view=international). Select Canadian banking complaints received or cases opened, then compare their direction of change with a foreign series. The Canadian numbers come directly from the annual firm-table totals in `web/data/reports.json`, independently of the selected firm. Earlier firm totals include credit unions through 2023. Before [1 November 2024](https://www.obsi.ca/en/for-consumers/faqs/single-ecb-transition-faqs/), the banking Data Cube excluded National Bank, RBC, TD, Tangerine and Scotiabank. The change of mandate is a break in coverage. An increase need not indicate a change in service.

- [UK Financial Ombudsman Service annual reports](https://www.gov.uk/government/collections/financial-ombudsman-service-annual-reports) count service-wide new cases for years ending in March, including non-bank products.
- [UK Financial Conduct Authority](https://www.fca.org.uk/data/complaints-data) counts complaints opened by firms in Banking and credit cards. We sum both calendar halves from a reviewed edition. This is an earlier step than an ombudsman case.
- [US Consumer Financial Protection Bureau](https://www.consumerfinance.gov/data-research/consumer-complaints/) public database totals use year received, include products beyond banking and can change as records are published (CC0).

Financial Ombudsman Service, annual reports and accounts. © Financial Conduct Authority, aggregate complaints data. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

The years label report ends. These are separate systems with different stages, service coverage, windows and customer bases. For each series, change is 100 × (last − first) / first. Index bars show 100 × count / first. A zero base disables indexing. Count bars share one zero-based scale. Missing periods remain blank. Neither chart measures customer risk or service quality. The public link contains just the two series, years and scale. Opening this view reads local static files. Source links take visitors to the named publisher.

## Expand or customize

Edit `web/comparison.json` to add a series, its reporting end month, definitions and presets. A point contains a whole count and its source URL. Add checked report years while preserving historical entries. In a reviewed [Data Drawer checkout](https://github.com/jsdyer/datadrawer), verify complete years, reuse terms and the latest archive revisions for the ukfos, ukcomplaints and uscomplaints collections. Run `python3 scripts/import_context.py ../datadrawer/web/data` to regenerate `web/benchmarks.json` for matching Canadian years. The third value in each imported row records the Data Drawer capture date. Check the resulting diff and report links before publishing. No visitor requests to external APIs or new credentials are needed. Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py`. Push the reviewed change to main for the Pages workflow and check both tabs at the published link.

Review each new annual PDF manually. Add a year with its report URL, four printed totals and one row per named firm, keeping literal zeros. Check definitions, page offsets, subtotal removal and all four sums. In web/model.mjs, review stageComparison for changes of definition. It compares adjacent report years by printed firm name and stage, retaining literal zeros. The 2025 change to closed cases prevents a difference across that boundary. Coverage changes in 2024 and 2025 are marked beside the figures. Update the wording and coverage notes in web/app.mjs and web/index.html when the reports change. Add topic/link pairs from the case studies section as useful. Adjust aliases, example, topic shortcuts and zero-based metric in web/data/settings.json. Preserve old editions. These editorial checks are manual and there is no scheduled import.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool obsiledger`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

No account, ads or saved profiles. Controls run in the browser. A shared link can include selections in its fragment. The shared counter receives aggregate tool events without the entered values. Following a source or related search opens its destination.
