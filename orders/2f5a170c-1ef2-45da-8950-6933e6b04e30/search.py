from collections import Counter
import json

def kaprekar_step(n):
    s = str(n).zfill(4)
    desc = int(''.join(sorted(s, reverse=True)))
    asc = int(''.join(sorted(s)))
    return desc - asc

def steps_to_6174(n):
    count = 0
    while n != 6174:
        n = kaprekar_step(n)
        count += 1
    return count

def main():
    counts = Counter()
    first_needing_max = None
    max_steps = -1
    for n in range(1000, 10000):
        s = str(n)
        if s[0] == s[1] == s[2] == s[3]:
            continue
        k = steps_to_6174(n)
        counts[str(k)] += 1
        if k > max_steps:
            max_steps = k
            first_needing_max = n
    steps = {str(k): counts[str(k)] for k in range(max_steps + 1)}
    result = {
        "start": 1000,
        "end": 9999,
        "excluded_repdigits": 9,
        "total": 8991,
        "steps": steps,
        "max_steps": max_steps,
        "first_needing_max": first_needing_max
    }
    print(json.dumps(result, separators=(",", ":")))

if __name__ == "__main__":
    main()