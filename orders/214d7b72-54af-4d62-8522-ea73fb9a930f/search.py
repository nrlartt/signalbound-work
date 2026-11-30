import json

def proper_divisor_sum(n):
    total = 0
    d = 1
    while d * d <= n:
        if n % d == 0:
            total += d
            other = n // d
            if other != d and other != n:
                total += other
        d += 1
    return total

limit = 10000
abundant = []
odd_abundant = []
multiple_of_6_above_6_nonabundant = None
for n in range(1, limit + 1):
    s = proper_divisor_sum(n)
    if s > n:
        abundant.append(n)
        if n % 2 == 1:
            odd_abundant.append(n)
for n in range(12, limit + 1, 6):
    if proper_divisor_sum(n) <= n:
        multiple_of_6_above_6_nonabundant = n
        break
result = {
    "limit": limit,
    "abundant_count": len(abundant),
    "first_ten": abundant[:10],
    "smallest_odd": odd_abundant[0] if odd_abundant else None,
    "odd_count": len(odd_abundant),
    "every_multiple_of_6_above_6_is_abundant": multiple_of_6_above_6_nonabundant is None,
    "counterexample_multiple_of_6": multiple_of_6_above_6_nonabundant
}
print(json.dumps(result, separators=(',', ':')))