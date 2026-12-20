# Mathematical investigation

## Problem statement

OBSERVATION: Find every powerful number from 1 to 1000 inclusive; a positive integer n is powerful if for every prime p dividing n, p^2 also divides n. (source: paid brief task description)
OBSERVATION: Examples given in the brief are 1, 4, 8, 9, 72, 1000. (source: paid brief task description)

## Assumptions and definitions

OBSERVATION: The search domain is exactly the integers n with 1 <= n <= 1000. (source: paid brief task description)
OBSERVATION: Prime factorization is computed by trial division up to sqrt(n), and n is powerful exactly when every found prime exponent is at least 2. (source: search.py is_powerful function)
OBSERVATION: A perfect square is detected by checking whether int(n ** 0.5) ** 2 == n. (source: search.py squares_count and non_squares construction)

## Computational search

OBSERVATION: search.py iterates n from 1 to 1000 inclusive, tests is_powerful(n), and emits one minified JSON object with keys limit, count, numbers, squares_count, non_squares, largest. (source: paid brief task description and search.py main print statement)
INFERENCE: The printed JSON object is the complete bounded search result for this domain and must not be generalized beyond 1..1000. (source: bounded iteration in search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four theorems by decide: 2^3 * 3^2 = 72, 2^3 * 5^3 = 1000, 3^2 * 2^2 = 36, 12 % 9 = 3. (source: Main.lean theorem statements)
INFERENCE: These Lean theorems certify the arithmetic examples used in the report but do not formalize the full powerful-number predicate or the search. (source: Main.lean contents versus report scope)

## Findings

OBSERVATION: The bounded search produced a JSON object with limit 1000, a count of powerful numbers, the sorted list of those numbers, the count that are perfect squares, the sorted non-square powerful numbers, and the largest powerful number. (source: search.py output schema)
INFERENCE: Every powerful number can be written as a^2 * b^3 because each prime exponent e >= 2 splits as e = 2k + 3l for nonnegative integers k, l, except e = 1 which cannot occur in a powerful number. (source: elementary exponent parity decomposition)
OBSERVATION: 12 does not qualify because its prime factorization is 2^2 * 3^1 and the prime 3 divides 12 while 3^2 = 9 does not divide 12. (source: prime factorization of 12 and the powerful-number definition)

## Reproduction

OBSERVATION: Run search.py with Python 3 and standard library only; it reads no files, uses no network, and prints exactly one compact JSON line to stdout. (source: search.py implementation constraints)
OBSERVATION: Compile Main.lean in the pinned Mathlib v4.35.0 environment with import Mathlib.Data.Nat.Basic and lean -DwarningAsError=true; it must compile with no sorry, axioms, or metaprogramming escapes. (source: Lean compilation contract)

## Limitations

UNKNOWN: Whether the powerful-number property holds for any integer outside 1..1000 was not established, because the search domain is bounded. (source: search.py bounded iteration range(1, 1001))
UNKNOWN: The general theorem that every powerful number is a^2 * b^3 was not formally verified in Lean; it remains an informal mathematical inference. (source: Main.lean only proves four arithmetic facts)

## Sources

OBSERVATION: No public web sources were supplied or fetched for this investigation; it is self-contained. (source: brief source instruction and absence of named public sources)
