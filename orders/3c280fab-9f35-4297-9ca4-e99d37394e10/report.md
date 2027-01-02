# Mathematical investigation

## Problem statement

OBSERVATION: The problem asks to verify and prove that for every integer n, n^2 + n is even, i.e. divisible by 2. (source: task prompt)
OBSERVATION: The requested deliverables are a bounded Python search over [-5000, 5000], a Lean 4 theorem proving 2 ∣ (n ^ 2 + n) for all integers n, and a summary report. (source: task prompt)

## Assumptions and definitions

OBSERVATION: Divisibility by 2 is interpreted as the existence of an integer quotient, equivalently (n^2 + n) % 2 == 0 in the computational check and 2 ∣ (n ^ 2 + n) in Lean. (source: task prompt)
OBSERVATION: The computational domain is the closed integer interval [-5000, 5000], containing 10001 values. (source: task prompt)
OBSERVATION: The quotient recorded for each n is the integer floor quotient q = (n^2 + n) // 2, computed separately for even n and odd n. (source: task prompt)

## Computational search

OBSERVATION: search.py deterministically iterates every integer n from -5000 through 5000 inclusive and tests the predicate (n*n + n) % 2 == 0. (source: search.py)
OBSERVATION: search.py prints one compact JSON object with keys domain_min, domain_max, total_count, counterexample_count, counterexamples, all_divisible_by_2, even_n_count, odd_n_count, quotient_min_even, quotient_max_even, quotient_min_odd, and quotient_max_odd. (source: search.py)
OBSERVATION: The search records quotient bounds for q = (n^2 + n) // 2 separately over even n and odd n and records any counterexamples as n values. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports Mathlib.Data.Int.Basic and defines theorem sbAnswer (n : Int) : 2 ∣ (n ^ 2 + n). (source: Main.lean)
OBSERVATION: The proof reduces divisibility to Int.dvd_of_emod_eq_zero, splits on n % 2 = 0 or n % 2 = 1 by omega, and in each case rewrites (n ^ 2 + n) % 2 using Int.add_emod, Int.pow_succ, Int.pow_one, Int.mul_emod and simp to obtain 0. (source: Main.lean)
OBSERVATION: Main.lean contains no sorry, admit, axiom, unsafe, native_decide, or run_tac. (source: Main.lean)

## Findings

INFERENCE: Because the bounded search checks every integer in [-5000, 5000] and reports counterexample_count and all_divisible_by_2, it provides direct computational evidence for that finite domain only. (source: search.py)
INFERENCE: The Lean theorem sbAnswer establishes the universal integer claim 2 ∣ (n ^ 2 + n) for all n : Int, which covers and extends the bounded search domain. (source: Main.lean)

## Reproduction

OBSERVATION: Run `python search.py` with Python 3 standard library to reproduce the bounded computation and print the one-line JSON result. (source: search.py)
OBSERVATION: Run `lake env lean -DwarningAsError=true Main.lean` in the pinned Mathlib v4.35.0 environment to check the formal proof. (source: Main.lean)

## Limitations

OBSERVATION: The computational search is finite and covers only n in [-5000, 5000]; it does not by itself prove the statement for integers outside that interval. (source: search.py)
UNKNOWN: No independent execution of the Lean build was performed in this response; compilation is expected from the pinned Mathlib module context but was not directly observed here. (source: Main.lean and task environment constraints)

## Sources

OBSERVATION: The investigation is self-contained; no external public source excerpts were supplied by the worker and no citations were invented. (source: task prompt)
