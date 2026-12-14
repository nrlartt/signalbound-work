import json
limit = 500
values = []
ways = {}
for n in range(1, limit + 1):
    pairs = []
    a = 0
    while a * a <= n:
        b2 = n - a * a
        b = 0
        while b * b <= b2:
            if b * b == b2 and a >= b:
                pairs.append([a, b])
            b += 1
        a += 1
    if pairs:
        values.append(n)
        if str(n) in ('50', '325', '500'):
            ways[str(n)] = pairs
missing_small = [n for n in range(1, 31) if n not in values]
result = {
    'limit': limit,
    'count': len(values),
    'values': values,
    'first_twelve': values[:12],
    'last_three': values[-3:],
    'ways': ways,
    'missing_small': missing_small
}
print(json.dumps(result, separators=(',', ':')))
