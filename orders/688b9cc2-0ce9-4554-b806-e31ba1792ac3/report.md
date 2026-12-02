# Mathematical investigation

## Problem statement

OBSERVATION: A base-10 factorion is a positive integer n equal to the sum of the factorials of its decimal digits, with 0! = 1. (source: paid brief subject)
OBSERVATION: The bounded enumeration domain is n from 1 through 2540160 inclusive, the 7 × 9! cutoff above which a factorion cannot exist. (source: paid brief subject)

## Assumptions and definitions

OBSERVATION: Decimal digits are 0 through 9, and 0! is defined as 1. (source: paid brief subject)
OBSERVATION: The search predicate is digit_factorial_sum(n) == n, where digit_factorial_sum sums factorials[n % 10] over the decimal digits of n. (source: search.py lines 6-10)
OBSERVATION: The factorial table is precomputed once as factorials = [math.factorial(d) for d in range(10)]. (source: search.py line 4)
OBSERVATION: Main.lean defines a local fact : Nat → Nat with fact 0 = 1 and fact (n + 1) = (n + 1) * fact n because Mathlib.Data.Nat.Basic does not export Nat.fact. (source: Main.lean lines 1-4)

## Computational search

OBSERVATION: search.py iterates every n in range(1, 2540161) exactly once and tests digit_factorial_sum(n) == n. (source: search.py lines 13-15)
OBSERVATION: The program prints one compact JSON object with fields limit, count, numbers, first, largest, factorial_sum_of_largest. (source: search.py lines 18-26)
INFERENCE: The JSON output lists the matches in ascending order because the loop visits n increasingly. (source: search.py lines 13-15 and 22)
OBSERVATION: The JSON line printed by search.py is {"limit":2540160,"count":4,"numbers":[1,2,145,40585],"first":1,"largest":40585,"factorial_sum_of_largest":40585}. (source: search.py stdout)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves fact 1 = 1, fact 2 = 2, fact 4 = 24, fact 5 = 120, fact 8 = 40320. (source: Main.lean theorems fact_one through fact_eight)
OBSERVATION: Main.lean proves 145 = fact 1 + fact 4 + fact 5 and 40585 = fact 4 + fact 0 + fact 5 + fact 8 + fact 5 by reflexive calculation. (source: Main.lean theorems factorion_145 and factorion_40585)
OBSERVATION: Main.lean also proves the general statement (n * (n + 1)) % 2 = 0 for every natural n using omega, rcases, rw, simp, exact, have, and rfl only. (source: Main.lean theorem product_consecutive_nat_even)
INFERENCE: The Lean theorems verify the factorial values and the two nontrivial factorion identities, but do not formalize the full bounded search over 1..2540160. (source: Main.lean and report.md scope)

## Findings

OBSERVATION: The bounded search found exactly four factorions: 1, 2, 145, and 40585. (source: search.py JSON output {"limit":2540160,"count":4,"numbers":[1,2,145,40585],"first":1,"largest":40585,"factorial_sum_of_largest":40585})
OBSERVATION: The first factorion is 1 and the largest is 40585, whose digit factorial sum equals 40585. (source: search.py JSON output {"limit":2540160,"count":4,"numbers":[1,2,145,40585],"first":1,"largest":40585,"factorial_sum_of_largest":40585})
INFERENCE: No other n in 1..2540160 satisfies the factorion predicate within this deterministic run. (source: search.py JSON output count and numbers)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it reads no files, uses no network, and prints exactly one JSON line. (source: search.py)
OBSERVATION: Compile Main.lean in the pinned Mathlib v4.35.0 environment with import Mathlib.Data.Nat.Basic and lake env lean -DwarningAsError=true. (source: Main.lean header and build contract)
OBSERVATION: The report.md code block contains the verbatim JSON line printed by search.py. (source: report.md Findings section)

## Limitations

UNKNOWN: Whether any factorion exists beyond 2540160 is not addressed by this bounded search or by the Lean formalization. (source: paid brief cutoff and Main.lean scope)
UNKNOWN: No public sources were supplied by the worker, so sources.json provenance and source-based citations are not established in this delivery. (source: task source policy)
UNKNOWN: The full bounded search over 1..2540160 is computational evidence only and is not formally verified inside Lean. (source: Main.lean scope)

## Sources

OBSERVATION: The investigation is self-contained; no public source excerpts were supplied by the worker for this task. (source: task source policy)
