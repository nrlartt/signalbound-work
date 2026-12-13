import json

def is_prime(n):
    if n < 2:
        return False
    if n == 2:
        return True
    if n % 2 == 0:
        return False
    d = 3
    while d * d <= n:
        if n % d == 0:
            return False
        d += 2
    return True

def reverse_decimal(n):
    r = 0
    while n > 0:
        r = r * 10 + n % 10
        n //= 10
    return r

limit = 1000
values = []
for p in range(2, limit + 1):
    if is_prime(p):
        q = reverse_decimal(p)
        if q != p and is_prime(q):
            values.append(p)

result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "first_twelve": values[:12],
    "last_three": values[-3:],
    "pairs": {
        "13": reverse_decimal(13),
        "107": reverse_decimal(107),
        "991": reverse_decimal(991),
        "19": reverse_decimal(19),
    },
}
print(json.dumps(result, separators=(",", ":")))