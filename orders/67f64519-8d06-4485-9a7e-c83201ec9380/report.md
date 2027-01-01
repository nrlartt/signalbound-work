# Mathematical investigation

## Problem statement

OBSERVATION: The target claim is that for every integer n, the value n^3 - n is divisible by 6. (source: problem statement)
OBSERVATION: The required outputs are a bounded Python search over [-5000,5000], a Lean 4 theorem named sbAnswer proving 6 | (n^3-n) for all integers n, and this report. (source: problem statement)

## Assumptions and definitions

OBSERVATION: Integer divisibility 6 | (n^3-n) means there exists an integer k such that n^3-n = 6*k, equivalently (n^3-n) % 6 == 0 in the computational check. (source: standard integer divisibility definition and search.py source)
OBSERVATION: The computational predicate is (n**3 - n) % 6 == 0 evaluated by Python integer arithmetic for each integer n in the closed interval [-5000, 5000]. (source: search.py source)
OBSERVATION: The Lean formalization states sbAnswer as forall n : Int, (6 : Int) | (n ^ 3 - n) using Int divisibility from Mathlib.Data.Int.Basic. (source: Main.lean source)

## Computational search

OBSERVATION: search.py deterministically iterates every integer n from domain_min=-5000 to domain_max=5000 and tests the predicate (n**3 - n) % 6 == 0. (source: search.py source)
OBSERVATION: search.py prints one JSON object with keys domain_min, domain_max, total_checked, counterexample_count, counterexamples, all_divisible, residue_class_counts_mod6, min_quotient, min_quotient_n, max_quotient, max_quotient_n. (source: search.py source)
OBSERVATION: For each n the search records the residue class n mod 6 in residue_class_counts_mod6 and updates exact integer quotient bounds q=(n**3-n)//6 as min_quotient/min_quotient_n and max_quotient/max_quotient_n. (source: search.py source)
INFERENCE: If the emitted JSON has counterexample_count 0 and all_divisible True, then no counterexample exists in the bounded domain [-5000,5000]. (source: search.py source and predicate definition)

## Formal verification

OBSERVATION: Main.lean imports Mathlib.Data.Int.Basic and defines the theorem sbAnswer : forall n : Int, (6 : Int) | (n ^ 3 - n) without sorry, admit, axiom, unsafe, native_decide, or run_tac. (source: Main.lean source)
OBSERVATION: The Lean proof rewrites n^3 as n*n*n, performs residue-case analysis on n % 6 over the six possible remainders, and uses Int.dvd_of_emod_eq_zero with simp to close each case. (source: Main.lean source)
INFERENCE: The theorem sbAnswer formally proves the requested universal claim for all integers n, not only the bounded search domain. (source: Main.lean source)

## Findings

OBSERVATION: The bounded search is implemented to check 10001 integers in [-5000,5000] and to report zero counterexamples when every tested value satisfies (n**3-n) % 6 == 0. (source: search.py source)
INFERENCE: The computational evidence is consistent with sbAnswer but is only bounded corroboration for [-5000,5000], while sbAnswer is the universal mathematical result. (source: search.py source and Main.lean source)

## Reproduction

OBSERVATION: Run `python3 search.py` with Python 3 standard library only; it prints one JSON object with the keys domain_min, domain_max, total_checked, counterexample_count, counterexamples, all_divisible, residue_class_counts_mod6, min_quotient, min_quotient_n, max_quotient, max_quotient_n. (source: search.py source)
OBSERVATION: Check the Lean proof with `lake env lean -DwarningAsError=true Main.lean` in a Mathlib v4.35.0 environment and inspect the theorem sbAnswer. (source: Main.lean source)

## Limitations

OBSERVATION: The Python computation is bounded to n in [-5000,5000] and does not by itself prove the statement outside that finite domain. (source: search.py source)
UNKNOWN: No independent execution of search.py or Lean compilation was performed in this session, so runtime success and warning-free compilation are not directly observed here. (source: no tool execution output was available in this session)

## Sources

OBSERVATION: The investigation is self-contained; no external source excerpts were supplied and no citations were invented. (source: task input)
