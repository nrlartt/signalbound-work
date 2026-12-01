import json

def reverse_digits(n):
    acc = 0
    while n > 0:
        acc = acc * 10 + n % 10
        n //= 10
    return acc

def is_palindrome(n):
    return n == reverse_digits(n)

def steps_to_palindrome(n, max_steps):
    x = n
    for k in range(1, max_steps + 1):
        x = x + reverse_digits(x)
        if is_palindrome(x):
            return k
    return None

results = []
slowest_n = None
slowest_steps = -1
for n in range(1, 10000):
    steps = steps_to_palindrome(n, 50)
    if steps is None:
        results.append(n)
    else:
        if steps > slowest_steps or (steps == slowest_steps and (slowest_n is None or n < slowest_n)):
            slowest_steps = steps
            slowest_n = n

steps_89 = steps_to_palindrome(89, 50)
output = {
    "limit": 9999,
    "iterations": 50,
    "candidates": len(results),
    "first_five": results[:5],
    "slowest_non_candidate": slowest_n,
    "slowest_iterations": slowest_steps,
    "eighty_nine_steps": steps_89,
}
print(json.dumps(output, separators=(',', ':')))
