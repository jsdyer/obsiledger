"""Extract overlapping, complete annual benchmarks from a reviewed Data Drawer checkout."""
import argparse
from calendar import monthrange
from datetime import date
import json
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def annual(folder, spec, year):
    """Require every scheduled component and use the last indexed revision."""
    index = load(folder / 'index.json')['latest']
    about = load(folder / 'about.json')
    months = (1, 7) if spec.get('halves') else (1 if spec['end'] == 12 else spec['end'],)
    total = 0
    stamps = []
    for month in months:
        period = f'{year}-{month:02}'
        part = index[period]
        record = next(r for r in load(folder / part['file'])
                      if r['period'] == period and r['hash'] == part['hash'])
        if date.fromisoformat(record['observed'][:10]) <= date(year, spec['end'], monthrange(year, spec['end'])[1]):
            raise ValueError(f'Check incomplete period {period}')
        stamps.append(record['observed'][:10])
        row = next(r for r in record['rows'] if r['id'] == spec['metric'])
        if not isinstance(row['value'], int) or row['value'] < 0:
            raise ValueError(f'Invalid annual figure for {period}')
        total += row['value']
        source = row.get('source') or (record['source'] if spec['drawer'] == 'ukfos' else about['url'])
        if not source.startswith('https://'):
            raise ValueError('Unexpected source')
        if spec.get('halves') and not row.get('licence_record'):
            raise ValueError('Missing FCA licence listing')
    return [total, source, max(stamps)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='Data Drawer web/data directory')
    args = parser.parse_args()
    config = load(WEB / 'comparison.json')
    years = set()
    for item in config['domestic'].values():
        years.update(map(int, item.get('points') or load(WEB / 'data/reports.json')))
    output = {}
    for key, spec in config['foreign'].items():
        if 'drawer' in spec:
            output[key] = {year: annual(args.directory / spec['drawer'], spec, year)
                           for year in sorted(years)}
    (WEB / 'benchmarks.json').write_text(json.dumps(output, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
