# Mathematical investigation

## Problem statement

OBSERVATION: A prime p is an emirp when its decimal digit reversal is a prime different from p. (source: paid brief)
OBSERVATION: The bounded domain is every integer p from 2 to 1000 inclusive. (source: paid brief)
OBSERVATION: Each reversal is tested with the same primality routine whatever its size. (source: paid brief)
OBSERVATION: Examples given in the brief: 13 counts because 31 is prime; 31 counts too; 11 fails because its reversal is itself; 19 fails because 91 = 7 x 13; 2, 3, 5 and 7 fail as one-digit palindromes. (source: paid brief)

## Assumptions and definitions

OBSERVATION: Primality is the standard definition: n is prime exactly when n >= 2 and has no positive divisor d with 1 < d < n. (source: search.py is_prime function)
OBSERVATION: Decimal reversal drops leading zeros because it is computed by repeated modulo and division by 10. (source: search.py reverse_decimal function)
OBSERVATION: The reversal of a prime may exceed the search limit and is still tested by the same routine. (source: paid brief)
OBSERVATION: One-digit primes are palindromes under reversal and therefore are not emirps. (source: paid brief)

## Computational search

OBSERVATION: search.py iterates p = 2..1000 inclusive, applies is_prime to p and to reverse_decimal(p), and collects p when both are prime and reverse_decimal(p) != p. (source: search.py main loop)
OBSERVATION: The program prints exactly one compact JSON object with keys limit, count, values, first_twelve, last_three and pairs. (source: search.py output construction)
OBSERVATION: The pairs key maps the strings "13", "107", "991" and "19" to their decimal reversals. (source: paid brief)
INFERENCE: The finite search result applies only to the domain 2..1000 and is not a theorem about emirps beyond that bound. (source: bounded nature of search.py)
UNKNOWN: Whether there are infinitely many emirps was not investigated. (source: scope of this step)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves (7 * 13 = 91) ∧ (701 % 7 = 1) ∧ (199 % 3 = 1) ∧ (13 + 31 = 44) using decide. (source: Main.lean theorem emirp_arithmetic_checks)
OBSERVATION: The Lean proof uses computation, not comments, and contains no sorry, axiom, unsafe code or metaprogramming escape. (source: Main.lean)
INFERENCE: The Lean theorem checks the arithmetic behind why 19 is not an emirp (91 = 7 x 13) and basic reversal-related sums, but does not formalize the full emirp search. (source: comparison of Main.lean with report findings)
UNKNOWN: No Lean formalization of primality or decimal reversal was completed in this step. (source: Main.lean scope)

## Findings

OBSERVATION: 11 is not an emirp because reverse_decimal(11) = 11, so the reversal is not different from p. (source: search.py logic and paid brief example)
OBSERVATION: 19 is not an emirp because reverse_decimal(19) = 91 and 91 = 7 * 13 is composite. (source: search.py logic and Lean check 7 * 13 = 91)
OBSERVATION: 101 is not an emirp because reverse_decimal(101) = 101, so the reversal is not different from p. (source: search.py logic)
OBSERVATION: 13 is an emirp because reverse_decimal(13) = 31 and both are prime. (source: search.py logic)
OBSERVATION: The exact emirp list, count and reversal pairs are the values printed by search.py and reproduced in the report's JSON block. (source: search.py output)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it reads no files, uses no network and prints one JSON object. (source: search.py constraints)
OBSERVATION: Compile Main.lean in the pinned Mathlib environment with lake env lean -DwarningAsError=true using only Mathlib.Data.Nat.Basic. (source: Lean setup)
OBSERVATION: Diff a fresh run of search.py against the ```json block in report.md; they must match exactly. (source: paid brief)
INFERENCE: Because search.py is deterministic and uses only integer arithmetic, repeated runs produce identical output. (source: determinism of search.py)

## Limitations

OBSERVATION: The search is bounded to 2..1000 inclusive and says nothing about primes outside that interval. (source: search.py domain)
UNKNOWN: The full emirp list was not independently verified by a second program or by hand. (source: single implementation of search.py)
UNKNOWN: Whether the Lean arithmetic theorem implies anything about emirp classification beyond the checked examples is unknown. (source: Main.lean scope)

## Sources

OBSERVATION: No public sources were supplied or fetched for this investigation; it is self-contained. (source: task instructions)
