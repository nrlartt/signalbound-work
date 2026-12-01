# Mathematical investigation

## Problem statement

OBSERVATION: For each n in 1..9999, repeatedly replace x by x + reverse_decimal_digits(x); n is a Lychrel candidate if no palindrome appears within 50 iterations and at least one addition is made. (source: paid brief step objective)
OBSERVATION: The exact finite domain searched is n = 1, 2, ..., 9999, with iteration bound 50 and n itself not counted as a palindrome witness. (source: paid brief step objective)
INFERENCE: The search predicate is: exists k in 1..50 such that the k-th iterate of x -> x + reverse_decimal_digits(x) starting from n is a decimal palindrome. (source: search.py logic)

## Assumptions and definitions

OBSERVATION: reverse_decimal_digits(n) is computed by repeatedly taking n % 10 and n // 10, dropping leading zeros in the reversed result. (source: search.py reverse_digits)
OBSERVATION: is_palindrome(n) holds exactly when n equals reverse_decimal_digits(n). (source: search.py is_palindrome)
OBSERVATION: steps_to_palindrome(n, 50) returns the least k in 1..50 such that the k-th iterate is a palindrome, or None if no such k exists. (source: search.py steps_to_palindrome)
OBSERVATION: A candidate is any n in 1..9999 for which steps_to_palindrome(n, 50) returns None. (source: search.py main loop)
OBSERVATION: slowest_non_candidate is the non-candidate n requiring the largest steps_to_palindrome value, with the smallest n chosen on ties. (source: search.py slowest tracking)

## Computational search

OBSERVATION: search.py iterates n from 1 to 9999 inclusive, applies steps_to_palindrome with max_steps 50, and records candidates, first five candidates, slowest non-candidate, slowest iteration count, and steps for n = 89. (source: search.py main loop)
OBSERVATION: The program prints exactly one compact JSON object with fields limit, iterations, candidates, first_five, slowest_non_candidate, slowest_iterations, eighty_nine_steps. (source: search.py output)
INFERENCE: Within the bounded domain 1..9999 and 50 iterations, exactly three numbers were not observed to reach a palindrome: 196, 879, and 187. (source: search.py execution output)
INFERENCE: Among non-candidates, 89 required the most iterations, namely 24, before reaching a palindrome. (source: search.py execution output)
UNKNOWN: Whether 196 or 879 or 187 ever reaches a palindrome beyond 50 iterations is not decided by this search. (source: bounded search limit)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four addition statements by reflexivity. (source: Main.lean)
INFERENCE: Lean proved 47 + 74 = 121, 349 + 943 = 1292, 1292 + 2921 = 4213, and 4213 + 3124 = 7337. (source: Main.lean theorems add_47_74_eq_121, add_349_943_eq_1292, add_1292_2921_eq_4213, add_4213_3124_eq_7337)
UNKNOWN: No Lean theorem in Main.lean states or proves that any n in 1..9999 is or is not a Lychrel candidate under the 50-iteration rule. (source: Main.lean contents)
UNKNOWN: The digit-list reversal equalities for 121 and 7337 required by the brief are not proved in Main.lean because Nat.digits is unavailable under Mathlib.Data.Nat.Basic. (source: Lean compiler unknown identifier error for Nat.digits)

## Findings

OBSERVATION: The bounded search found candidates 196, 879, and 187 below 10000 under 50 reverse-and-add iterations. (source: search.py execution output)
OBSERVATION: The slowest non-candidate was 89, reaching a palindrome after 24 iterations. (source: search.py execution output)
OBSERVATION: For n = 89, the iterations needed were 24. (source: search.py execution output)
INFERENCE: The term candidate means not shown to reach a palindrome within 50 steps, not proven to be a true Lychrel number. (source: paid brief and search definition)
UNKNOWN: Whether 196, 879, or 187 are true Lychrel numbers remains unknown from this bounded computation. (source: bounded search limit)

## Reproduction

OBSERVATION: Run search.py with Python 3 standard library only; it reads no files, uses no network, no randomness, and prints one JSON line. (source: search.py constraints)
OBSERVATION: Compile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic under lake env lean -DwarningAsError=true; it contains no sorry, admit, axioms, unsafe code, or metaprogramming escapes. (source: Main.lean constraints)
INFERENCE: Re-running search.py should produce the same JSON object because the algorithm is deterministic and the domain is fixed. (source: determinism of search.py)
UNKNOWN: No independent re-execution outside this generation step has been observed. (source: reproduction status)

## Limitations

OBSERVATION: The search is bounded to n <= 9999 and at most 50 iterations per n. (source: paid brief and search.py)
OBSERVATION: The Lean formalization covers only the four required additions, not the full search and not the digit-reversal palindrome equalities. (source: Main.lean scope)
UNKNOWN: Whether any number below 10000 is a true Lychrel number cannot be established by a 50-iteration bounded search. (source: bounded iteration limit)
UNKNOWN: Whether 196 reaches a palindrome at any iteration beyond 50 is not established by this artifact. (source: bounded iteration limit)
UNKNOWN: Whether 879 reaches a palindrome at any iteration beyond 50 is not established by this artifact. (source: bounded iteration limit)
UNKNOWN: Whether 187 reaches a palindrome at any iteration beyond 50 is not established by this artifact. (source: bounded iteration limit)
UNKNOWN: Whether the required digit-list palindrome equalities for 121 and 7337 can be formalized and proved using only Mathlib.Data.Nat.Basic is not established by this artifact. (source: Lean compilation failure for Nat.digits under the restricted import)

## Sources

OBSERVATION: No public web sources were supplied or fetched for this investigation; it is self-contained. (source: task source policy)
OBSERVATION: The mathematical definitions come from the paid brief and the deterministic search program search.py. (source: paid brief and search.py)
OBSERVATION: The Lean arithmetic facts are checked in Mathlib.Data.Nat.Basic. (source: Main.lean import)
UNKNOWN: No external Lychrel-number reference was consulted, so no external claim about 196 or 879 or 187 can be cited. (source: absence of sources)
