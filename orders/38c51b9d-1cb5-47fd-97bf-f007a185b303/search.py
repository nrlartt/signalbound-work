import json

def factorize(n):
    factors = []
    m = n
    p = 2
    while p * p <= m:
        while m % p == 0:
            factors.append(p)
            m //= p
        p += 1
    if m > 1:
        factors.append(m)
    return factors

def is_carmichael(n):
    factors = factorize(n)
    if len(factors) < 3:
        return False
    if len(set(factors)) != len(factors):
        return False
    if len(factors) == 1:
        return False
    for p in factors:
        if (n - 1) % (p - 1) != 0:
            return False
    return True

results = []
for n in range(3, 100000):
    if is_carmichael(n):
        results.append((n, factorize(n)))

output = {
    "limit": 99999,
    "count": len(results),
    "numbers": [n for n, _ in results],
    "smallest": results[0][0] if results else None,
    "largest": results[-1][0] if results else None,
    "factorisations": {str(n): factors for n, factors in results},
}
print(json.dumps(output, separators=(",", ":")))