import json

def popcount(n):
    count = 0
    while n > 0:
        count += n & 1
        n >>= 1
    return count

def is_prime(k):
    if k < 2:
        return False
    if k == 2:
        return True
    if k % 2 == 0:
        return False
    d = 3
    while d * d <= k:
        if k % d == 0:
            return False
        d += 2
    return True

def pernicious(n):
    return is_prime(popcount(n))

limit = 1000
values = [n for n in range(1, limit + 1) if pernicious(n)]
first_twelve = values[:12]
last_three = values[-3:]
popcounts = {
    "3": popcount(3),
    "255": popcount(255),
    "998": popcount(998),
    "1000": popcount(1000),
}
result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "first_twelve": first_twelve,
    "last_three": last_three,
    "popcounts": popcounts,
}
print(json.dumps(result, separators=(',', ':')))