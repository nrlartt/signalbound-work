import json

def is_prime(n: int) -> bool:
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    d = 3
    while d * d <= n:
        if n % d == 0:
            return False
        d += 2
    return True

def is_palindrome(n: int) -> bool:
    s = str(n)
    return s == s[::-1]

limit = 100000
primes = [n for n in range(2, limit) if is_prime(n) and is_palindrome(n)]
by_digits = {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
for p in primes:
    by_digits[str(len(str(p)))] += 1
result = {
    "limit": limit,
    "count": len(primes),
    "primes": primes,
    "by_digits": by_digits,
    "smallest": primes[0],
    "largest": primes[-1],
}
print(json.dumps(result, separators=(",", ":")))