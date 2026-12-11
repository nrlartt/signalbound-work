import json

def prime_factors(n):
    factors = []
    d = 2
    while d * d <= n:
        while n % d == 0:
            factors.append(d)
            n //= d
        d += 1
    if n > 1:
        factors.append(n)
    return factors

LIMIT = 1000
values = []
for n in range(2, LIMIT + 1):
    factors = prime_factors(n)
    if len(factors) == 3 and len(set(factors)) == 3:
        values.append(n)
values.sort()
count = len(values)
first_twelve = values[:12]
last_three = values[-3:]
factors_map = {}
for v in values:
    fs = tuple(sorted(prime_factors(v)))
    factors_map[str(v)] = [fs[0], fs[1], fs[2]]
result = {
    "limit": LIMIT,
    "count": count,
    "values": values,
    "first_twelve": first_twelve,
    "last_three": last_three,
    "factors": factors_map
}
print(json.dumps(result))