import json

def digit_sum(n):
    total = 0
    while n > 0:
        total += n % 10
        n //= 10
    return total

def is_harshad(n):
    s = digit_sum(n)
    return s > 0 and n % s == 0

limit = 10000
harshad = [n for n in range(1, limit + 1) if is_harshad(n)]
first_twenty = harshad[:20]
longest_run = 0
longest_run_start = None
current_run = 0
current_start = None
for n in range(1, limit + 1):
    if is_harshad(n):
        if current_run == 0:
            current_start = n
        current_run += 1
        if current_run > longest_run:
            longest_run = current_run
            longest_run_start = current_start
    else:
        current_run = 0
multiples_of_ten_harshad = [n for n in range(10, limit + 1, 10) if is_harshad(n)]
result = {
    "limit": limit,
    "count": len(harshad),
    "first_twenty": first_twenty,
    "longest_run": longest_run,
    "longest_run_start": longest_run_start,
    "multiples_of_ten_check": len(multiples_of_ten_harshad),
}
print(json.dumps(result, separators=(',', ':')))