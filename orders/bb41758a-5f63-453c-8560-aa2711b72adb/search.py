import json

limit = 100000
max_root = 0
while (max_root + 1) ** 3 <= limit:
    max_root += 1

representations = {}
for a in range(1, max_root + 1):
    a3 = a ** 3
    for b in range(a, max_root + 1):
        n = a3 + b ** 3
        if n > limit:
            break
        representations.setdefault(n, []).append([a, b])

values = sorted(n for n, pairs in representations.items() if len(pairs) >= 2)
pairs = {str(n): representations[n] for n in values}
result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "pairs": pairs,
    "smallest": values[0] if values else None,
    "largest": values[-1] if values else None,
}
print(json.dumps(result, separators=(",", ":")))