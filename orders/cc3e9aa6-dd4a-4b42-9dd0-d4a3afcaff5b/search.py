import json

LIMIT = 1000000

def is_narcissistic(n):
    s = str(n)
    k = len(s)
    return n == sum(int(d) ** k for d in s)

found = [n for n in range(1, LIMIT + 1) if is_narcissistic(n)]
by_digits = {str(k): sum(1 for n in found if len(str(n)) == k) for k in range(1, 7)}
result = {
    "limit": LIMIT,
    "count": len(found),
    "numbers": found,
    "by_digits": by_digits,
    "largest": found[-1] if found else None,
    "check_9474": 9 ** 4 + 4 ** 4 + 7 ** 4 + 4 ** 4,
}
print(json.dumps(result, separators=(",", ":")))