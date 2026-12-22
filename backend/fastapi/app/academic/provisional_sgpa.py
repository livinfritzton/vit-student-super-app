from decimal import Decimal, ROUND_HALF_UP

POINTS = dict(S=10, A=9, B=8, C=7, D=6, E=5, F=0, N=0)

def calculate_provisional_sgpa(grades):
    seen = set()
    credits = total = Decimal(0)
    excluded = []
    for row in grades:
        code = row.course_code.strip().upper()
        if not code or code in seen:
            raise ValueError('Missing or duplicate course code')
        seen.add(code)
        weight = Decimal(str(row.credits))
        if not weight.is_finite() or weight < 0:
            raise ValueError('Invalid credits')
        grade = row.grade.strip().upper()
        if not weight or grade not in POINTS:
            excluded.append(code)
            continue
        credits += weight
        total += weight * POINTS[grade]
    value = (total / credits).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP) if credits else None
    return {'provisional_sgpa': float(value) if value is not None else None,
            'graded_credits': float(credits), 'excluded_courses': excluded}
