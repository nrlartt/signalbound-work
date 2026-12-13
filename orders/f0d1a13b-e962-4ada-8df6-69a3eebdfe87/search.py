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

def blum_factors(n):
    for p in range(2, n):
        if n % p == 0 and is_prime(p):
            q = n // p
            if p < q and is_prime(q) and p % 4 == 3 and q % 4 == 3:
                return (p, q)
    return None

limit = 1000
values = []
factors = {}
for n in range(1, limit + 1):
    f = blum_factors(n)
    if f is not None:
        values.append(n)
        if str(n) in {"21", "77", "989", "993"}:
            factors[str(n)] = [f[0], f[1]]
result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "first_twelve": values[:12],
    "last_three": values[-3:],
    "factors": factors,
}
print(json.dumps(result, separators=(",", ":")))