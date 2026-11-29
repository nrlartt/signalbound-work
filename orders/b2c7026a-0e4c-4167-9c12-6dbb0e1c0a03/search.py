import json

def kaprekar_step(n):
    s = f"{n:04d}"
    digits = sorted(s)
    asc = int("".join(digits))
    desc = int("".join(reversed(digits)))
    return desc - asc

def steps_to_fixed(n):
    seen = set()
    steps = 0
    current = n
    while current != 6174:
        if current in seen:
            return None
        seen.add(current)
        current = kaprekar_step(current)
        steps += 1
        if steps > 20:
            return None
    return steps

starts = []
for n in range(1000, 10000):
    s = f"{n:04d}"
    if len(set(s)) == 1:
        continue
    starts.append(n)

results = {}
all_reach = True
max_steps = 0
histogram = {}
for n in starts:
    k = steps_to_fixed(n)
    if k is None:
        all_reach = False
    else:
        results[n] = k
        if k > max_steps:
            max_steps = k
        histogram[str(k)] = histogram.get(str(k), 0) + 1

fixed = kaprekar_step(6174) == 6174
output = {
    "starts": len(starts),
    "all_reach_6174": all_reach,
    "max_steps": max_steps,
    "steps_histogram": histogram,
    "fixed_point_check": fixed
}
print(json.dumps(output, separators=(",", ":")))