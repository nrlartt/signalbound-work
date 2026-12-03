import json

def keith_sequence(n):
    digits = [int(d) for d in str(n)]
    k = len(digits)
    seq = list(digits)
    while seq[-1] < n:
        seq.append(sum(seq[-k:]))
    return seq

results = []
for n in range(10, 100000):
    seq = keith_sequence(n)
    if seq[-1] == n:
        results.append((n, seq))

first_five = results[:5]
output = {
    "limit": 99999,
    "count": len(results),
    "numbers": [n for n, _ in results],
    "first_five": [n for n, _ in first_five],
    "largest": results[-1][0] if results else None,
    "sequences": {str(n): seq for n, seq in first_five},
}
print(json.dumps(output, separators=(",", ":")))