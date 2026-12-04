import json

def proper_divisors(n):
    result = []
    d = 1
    while d * d <= n:
        if n % d == 0:
            result.append(d)
            other = n // d
            if other != d and other != n:
                result.append(other)
        d += 1
    result.sort()
    return result

def sum_proper_divisors(n):
    total = 0
    d = 1
    while d * d <= n:
        if n % d == 0:
            total += d
            other = n // d
            if other != d and other != n:
                total += other
        d += 1
    return total

LIMIT = 100000
sums = [0] * (LIMIT + 1)
for n in range(1, LIMIT + 1):
    sums[n] = sum_proper_divisors(n)

pairs = []
for a in range(1, LIMIT + 1):
    b = sums[a]
    if b > a and b <= LIMIT and sums[b] == a:
        pairs.append([a, b])

result = {
    "limit": LIMIT,
    "count": len(pairs),
    "pairs": pairs,
    "smallest_pair": pairs[0] if pairs else None,
    "largest_pair": pairs[-1] if pairs else None,
    "divisors": {
        "220": proper_divisors(220),
        "284": proper_divisors(284),
        "1184": proper_divisors(1184),
        "1210": proper_divisors(1210),
    },
}
print(json.dumps(result, separators=(",", ":")))