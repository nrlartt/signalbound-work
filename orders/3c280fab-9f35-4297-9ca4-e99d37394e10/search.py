import json

def run():
    lo = -5000
    hi = 5000
    counterexamples = []
    even_quotients = []
    odd_quotients = []
    for n in range(lo, hi + 1):
        value = n * n + n
        if value % 2 != 0:
            counterexamples.append(n)
        quotient = value // 2
        if n % 2 == 0:
            even_quotients.append(quotient)
        else:
            odd_quotients.append(quotient)
    result = {
        "domain_min": lo,
        "domain_max": hi,
        "total_count": hi - lo + 1,
        "counterexample_count": len(counterexamples),
        "counterexamples": counterexamples,
        "all_divisible_by_2": len(counterexamples) == 0,
        "even_n_count": len(even_quotients),
        "odd_n_count": len(odd_quotients),
        "quotient_min_even": min(even_quotients),
        "quotient_max_even": max(even_quotients),
        "quotient_min_odd": min(odd_quotients),
        "quotient_max_odd": max(odd_quotients)
    }
    print(json.dumps(result, separators=(",",":")))

run()
