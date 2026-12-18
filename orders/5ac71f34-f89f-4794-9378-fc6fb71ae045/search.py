import json

def is_prime(n):
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    d = 3
    while d * d <= n:
        if n % d == 0:
            return False
        d += 2
    return True

def rotations(n):
    s = str(n)
    return [int(s[i:] + s[:i]) for i in range(len(s))]

def circular(n):
    return all(is_prime(r) for r in rotations(n))

limit = 100000
primes = [n for n in range(2, limit) if is_prime(n)]
circulars = [n for n in primes if circular(n)]
by_digits = {}
for n in circulars:
    key = str(len(str(n)))
    by_digits[key] = by_digits.get(key, 0) + 1
cycle_197 = rotations(197)
result = {
    "limit": limit,
    "count": len(circulars),
    "primes": circulars,
    "by_digits": by_digits,
    "largest": circulars[-1] if circulars else None,
    "cycle_197": cycle_197,
}
print(json.dumps(result, separators=(",", ":")))