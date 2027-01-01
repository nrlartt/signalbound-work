import json

def main():
    domain_min = -5000
    domain_max = 5000
    total_checked = 0
    counterexamples = []
    residue_class_counts_mod6 = {str(r): 0 for r in range(6)}
    min_quotient = None
    min_quotient_n = None
    max_quotient = None
    max_quotient_n = None
    for n in range(domain_min, domain_max + 1):
        total_checked += 1
        value = n ** 3 - n
        divisible = (value % 6 == 0)
        if not divisible:
            if len(counterexamples) < 20:
                counterexamples.append(n)
        residue = n % 6
        residue_class_counts_mod6[str(residue)] = residue_class_counts_mod6[str(residue)] + 1
        quotient = value // 6
        if min_quotient is None or quotient < min_quotient:
            min_quotient = quotient
            min_quotient_n = n
        if max_quotient is None or quotient > max_quotient:
            max_quotient = quotient
            max_quotient_n = n
    result = {
        "domain_min": domain_min,
        "domain_max": domain_max,
        "total_checked": total_checked,
        "counterexample_count": len(counterexamples),
        "counterexamples": counterexamples,
        "all_divisible": len(counterexamples) == 0,
        "residue_class_counts_mod6": residue_class_counts_mod6,
        "min_quotient": min_quotient,
        "min_quotient_n": min_quotient_n,
        "max_quotient": max_quotient,
        "max_quotient_n": max_quotient_n
    }
    print(json.dumps(result, sort_keys=True))

main()
