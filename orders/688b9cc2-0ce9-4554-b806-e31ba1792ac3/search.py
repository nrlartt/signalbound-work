import math
import json

factorials = [math.factorial(d) for d in range(10)]

def digit_factorial_sum(n):
    total = 0
    while n > 0:
        total += factorials[n % 10]
        n //= 10
    return total

limit = 2540160
matches = []
for n in range(1, limit + 1):
    if digit_factorial_sum(n) == n:
        matches.append(n)

result = {
    "limit": limit,
    "count": len(matches),
    "numbers": matches,
    "first": matches[0],
    "largest": matches[-1],
    "factorial_sum_of_largest": digit_factorial_sum(matches[-1])
}

print(json.dumps(result, separators=(',', ':')))