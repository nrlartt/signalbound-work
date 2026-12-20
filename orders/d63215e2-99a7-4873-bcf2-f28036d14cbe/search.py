import json

def is_powerful(n):
    if n < 1:
        return False
    m = n
    p = 2
    while p * p <= m:
        if m % p == 0:
            e = 0
            while m % p == 0:
                m //= p
                e += 1
            if e < 2:
                return False
        p += 1
    return True

limit = 1000
numbers = [n for n in range(1, limit + 1) if is_powerful(n)]
squares_count = sum(1 for n in numbers if int(n ** 0.5) ** 2 == n)
non_squares = [n for n in numbers if int(n ** 0.5) ** 2 != n]
largest = numbers[-1]
result = {"limit": limit, "count": len(numbers), "numbers": numbers, "squares_count": squares_count, "non_squares": non_squares, "largest": largest}
print(json.dumps(result, separators=(",", ":")))