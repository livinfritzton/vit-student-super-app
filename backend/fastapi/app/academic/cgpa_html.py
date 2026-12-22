"""Parse a sanitized VTOP cumulative summary without writing to storage."""
from dataclasses import dataclass
import re
from bs4 import BeautifulSoup
from app.academic.errors import InvalidAcademicData

GRADES = 'SABCDEFN'
HEADERS = ['Credits Registered', 'Credits Earned', 'CGPA'] + [f'{g} Grades' for g in GRADES]


@dataclass(frozen=True)
class CGPAReport:
    credits_registered: float
    credits_earned: float
    cgpa: float | None
    grade_counts: dict[str, int]

    @property
    def awaiting_publication(self) -> bool:
        return self.cgpa is None


def parse_cgpa_html(html: str) -> CGPAReport:
    tables = BeautifulSoup(html, 'html.parser').select('table.vtopCGPA')
    if len(tables) != 1:
        raise InvalidAcademicData('Expected one VTOP CGPA table.')
    rows = tables[0].find_all('tr')
    if len(rows) != 2:
        raise InvalidAcademicData('Expected two CGPA rows.')
    data = []
    for row, tag in zip(rows, ('th', 'td')):
        cells = row.find_all(recursive=False)
        if len(cells) != len(HEADERS) or any(c.name != tag for c in cells):
            raise InvalidAcademicData('Unexpected CGPA columns.')
        data.append([' '.join(c.get_text(' ', strip=True).split()) for c in cells])
    headers, values = data
    if headers != HEADERS:
        raise InvalidAcademicData('Unexpected CGPA headers or order.')
    if not all(re.fullmatch(r'[0-9]{1,12}(?:\.[0-9]{1,10})?', v) for v in values[:3]):
        raise InvalidAcademicData('Invalid credits or CGPA.')
    registered, earned, score = map(float, values[:3])
    if earned > registered or score > 10:
        raise InvalidAcademicData('Credits or CGPA outside valid range.')
    if not all(re.fullmatch(r'[0-9]{1,9}', v) for v in values[3:]):
        raise InvalidAcademicData('Invalid grade count.')
    counts = dict(zip(GRADES, map(int, values[3:])))
    pending = not (registered or earned or score or any(counts.values()))
    return CGPAReport(registered, earned, None if pending else score, counts)
