import json

LIMIT = 1000


def tau(n):
    result = 1
    m = n
    p = 2
    while p * p <= m:
        if m % p == 0:
            e = 0
            while m % p == 0:
                m //= p
                e += 1
            result *= e + 1
        p += 1
    if m > 1:
        result *= 2
    return result


values = [n for n in range(1, LIMIT + 1) if n % tau(n) == 0]
out = {
    "limit": LIMIT,
    "count": len(values),
    "values": values,
    "first_twelve": values[:12],
    "last_three": values[-3:],
    "divisor_counts": {str(k): tau(k) for k in (12, 96, 960, 1000)},
}
print(json.dumps(out, separators=(",", ":")))
