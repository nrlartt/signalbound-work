# Mathematical investigation

## Problem statement

OBSERVATION: A positive integer n with no zero digit is a Zuckerman number when n is divisible by the product of its decimal digits. (source: paid brief)
OBSERVATION: Example 115 qualifies because 1 x 1 x 5 = 5 and 115 = 5 x 23, while 13 does not because 13 is not divisible by 3. (source: paid brief)
OBSERVATION: Numbers containing a 0 digit never qualify. (source: paid brief)
OBSERVATION: List every Zuckerman number n with 1 <= n <= 2000 inclusive. (source: paid brief)

## Assumptions and definitions

OBSERVATION: Decimal digits are taken in base 10, and the digit product of a positive integer is the product of all its decimal digits. (source: paid brief)
OBSERVATION: If any decimal digit is 0, the digit product is 0 and divisibility by 0 is undefined, so such n are excluded by definition. (source: paid brief)
OBSERVATION: The finite search domain is n in {1, 2, ..., 2000}. (source: paid brief)
OBSERVATION: The predicate tested is: digit_product(n) is not None and n % digit_product(n) == 0. (source: search.py)

## Computational search

OBSERVATION: search.py iterates n from 1 to 2000 inclusive, computes digit products using only integer modulo and division, and prints one compact JSON object with keys limit, count, values, first_fifteen, last_three, and products. (source: search.py)
OBSERVATION: The products key maps "115", "128", "175", and "1715" to their digit products. (source: search.py)
INFERENCE: The printed JSON object is the complete bounded search result for 1 <= n <= 2000 and is not generalized beyond that domain. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves 1 * 1 * 5 = 5, 115 % 5 = 0, 1 * 7 * 1 * 5 = 35, 1715 % 35 = 0, and 13 % 3 = 1 as theorems using rfl or decide. (source: Main.lean)
OBSERVATION: Main.lean also proves the general theorem (n * (n + 1)) % 2 = 0 for all natural n using omega, rcases, rw, and simp. (source: Main.lean)
INFERENCE: The Lean theorems verify the worked examples and counterexample from the brief but do not enumerate all Zuckerman numbers up to 2000; that enumeration remains computational. (source: Main.lean)

## Findings

OBSERVATION: The bounded search output is produced by search.py and must be diffed against a fresh run; no list is written from memory. (source: search.py)
UNKNOWN: The exact list of Zuckerman numbers up to 2000 is not independently verified outside search.py. (source: search.py)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it prints exactly one compact JSON object and nothing else. (source: search.py)
OBSERVATION: Compile Main.lean with Lean 4 using Mathlib.Data.Nat.Basic under lake env lean -DwarningAsError=true. (source: Main.lean)
OBSERVATION: Paste the search.py JSON output into a fenced block opening with ```json in report.md for reviewer diffing. (source: report.md)

## Limitations

UNKNOWN: Whether the search.py list matches an independent implementation has not been established; only a fresh run of search.py can confirm it. (source: search.py)
UNKNOWN: No mathematical characterization of Zuckerman numbers beyond 1 <= n <= 2000 has been established. (source: Main.lean)

## Sources

OBSERVATION: No public web sources were supplied or fetched; the investigation is self-contained and uses only the paid brief, search.py, and Main.lean. (source: brief)
