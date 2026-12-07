# OBSI Ledger

[Open OBSI Ledger](https://coolcode.ca/obsiledger/) · By Jeffrey Dyer

Compare Canadian bank complaints by firm and year. Follow a number back to the report or find a published case like yours.

<!-- coolcode:guide -->
Choose Royal Bank of Canada in 2025 to distinguish 1,377 complaints received from 1,172 opened cases. Copy a citation with the original PDF page, or search separate OBSI examples by topic. Compare another firm across years, follow a matched ticker into Filing Delta or explore quarterly banking and investment volumes. Missing years have no reported row.
<!-- /coolcode:guide -->

## Sources and interpretation

The reviewed 2022–2025 [annual reports](https://www.obsi.ca/en/news-publications/annual-reports/) have 192 firm-year rows. Each entry in web/data/reports.json contains the printed firm name, physical PDF page, received, opened, final recommendations (closed cases in 2025) and resolved to satisfaction. Apostrophes and footnote markers are normalized. The sum checks exclude printed subtotals. The CSV includes the original page for every row. Annual counts cover different cohorts. The scope of credit unions changes and the single external complaints body transition affects 2025. Avoid rankings of service quality or success rates.

The separate web/data/cases.json contains short editorial topic descriptions and links to 60 public banking studies. No personal case files or case narratives are republished. For the much larger indexed register use the [official banking case summaries](https://www.obsi.ca/en/case-data-insights/banking-case-summaries/). This independent tool is unaffiliated with OBSI.

Quarterly counts in web/data/quarters.json transcribe page 5 of the linked Q2 2026 report. Keep eight consecutive preliminary quarters from one edition, verify both sectors sum to the printed totals and update the dates on the page when replacing them. These industry totals are independent of the annual firm filter. Filing links in settings.json match the published bank label to its issuer by ticker and SEC CIK. Add the reverse match in Filing Delta when expanding. Subsidiaries stay separate.

## Expand or customize

Review each new annual PDF manually. Add a year with its report URL, four printed totals and one row per named firm, keeping literal zeros. Check definitions, page offsets, subtotal removal and all four sums. Update any changed wording in web/app.mjs and web/index.html. Add topic/link pairs from the case studies section as useful. Adjust aliases, example, topic shortcuts and zero-based metric in web/data/settings.json. Preserve old editions. These editorial checks are manual and there is no scheduled import.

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
