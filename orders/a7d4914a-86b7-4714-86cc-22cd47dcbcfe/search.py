import json

def proper_divisor_sum(n):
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

limit = 20000
sigma = [0] * (limit + 1)
for n in range(1, limit + 1):
    sigma[n] = proper_divisor_sum(n)

pairs = []
for a in range(1, limit + 1):
    b = sigma[a]
    if b > a and b <= limit and sigma[b] == a:
        pairs.append([a, b])

result = {
    "limit": limit,
    "count": len(pairs),
    "pairs": pairs,
    "smallest_pair": pairs[0] if pairs else None,
    "largest_member": max(max(pair) for pair in pairs) if pairs else None,
    "sigma_check": {"220": sigma[220], "284": sigma[284]}
}
print(json.dumps(result, separators=(",", ":")))