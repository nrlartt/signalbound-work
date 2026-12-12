import json

LIMIT = 1000
values = []
exps = {}
for n in range(1, LIMIT + 1):
    m = n
    a = 0
    b = 0
    c = 0
    while m % 2 == 0:
        m //= 2
        a += 1
    while m % 3 == 0:
        m //= 3
        b += 1
    while m % 5 == 0:
        m //= 5
        c += 1
    if m == 1:
        values.append(n)
        if n in (60, 972, 1000):
            exps[str(n)] = [a, b, c]

result = {
    "limit": LIMIT,
    "count": len(values),
    "values": values,
    "first_twelve": values[:12],
    "last_three": values[-3:],
    "exponents": exps,
}
print(json.dumps(result, separators=(",", ":")))
