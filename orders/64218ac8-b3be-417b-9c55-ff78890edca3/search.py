import json

def factorise(n):
    factors = []
    p = 2
    while p * p <= n:
        if n % p == 0:
            e = 0
            while n % p == 0:
                n //= p
                e += 1
            factors.append([p, e])
        p += 1
    if n > 1:
        factors.append([n, 1])
    return factors

def is_powerful(n):
    for p, e in factorise(n):
        if e < 2:
            return False
    return True

def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def is_perfect_power(n):
    k = 2
    while 2 ** k <= n:
        lo = 2
        hi = n
        while lo <= hi:
            mid = (lo + hi) // 2
            power = mid ** k
            if power == n:
                return True
            if power < n:
                lo = mid + 1
            else:
                hi = mid - 1
        k += 1
    return False

def is_achilles(n):
    return is_powerful(n) and not is_perfect_power(n)

limit = 5000
values = [n for n in range(2, limit + 1) if is_achilles(n)]
factorisations = {}
for n in [72, 108, 200, 4900]:
    factorisations[str(n)] = factorise(n)
result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "first_five": values[:5],
    "last_three": values[-3:],
    "factorisations": factorisations
}
print(json.dumps(result, separators=(",", ":")))