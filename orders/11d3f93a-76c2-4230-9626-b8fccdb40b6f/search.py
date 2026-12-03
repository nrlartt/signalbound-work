import math
import json

def phi(n):
    result = n
    p = 2
    m = n
    while p * p <= m:
        if m % p == 0:
            while m % p == 0:
                m //= p
            result -= result // p
        p += 1
    if m > 1:
        result -= result // m
    return result

def chain(n):
    values = []
    current = n
    while current != 1:
        current = phi(current)
        values.append(current)
    return values

limit = 100000
perfect = []
for n in range(3, limit + 1):
    if sum(chain(n)) == n:
        perfect.append(n)
first_five = perfect[:5]
chains = {}
for n in first_five:
    chains[str(n)] = chain(n)
result = {
    "limit": limit,
    "count": len(perfect),
    "numbers": perfect,
    "first_five": first_five,
    "largest": perfect[-1] if perfect else None,
    "chains": chains,
}
print(json.dumps(result, separators=(',', ':')))