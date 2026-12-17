# Mathematical investigation

## Problem statement

OBSERVATION: A narcissistic (Armstrong) number is a positive integer with k decimal digits equal to the sum of its digits each raised to the power k; example 153 = 1^3 + 5^3 + 3^3. (source: Paid brief)
OBSERVATION: The bounded search domain is every integer n from 1 to 1000000 inclusive. (source: Paid brief)

## Assumptions and definitions

OBSERVATION: Decimal digit length k is the length of the standard base-10 representation without leading zeros. (source: search.py line 3)
OBSERVATION: The predicate tested is n == sum(int(d) ** k for d in str(n)) where k = len(str(n)). (source: search.py lines 3-5)
OBSERVATION: The Lean formalization proves four named digit-power identities by computation, not the full 1..1000000 enumeration. (source: Main.lean lines 1-8)

## Computational search

OBSERVATION: search.py iterates range(1, 1000001) deterministically using only the Python standard library and prints one compact JSON object with keys limit, count, numbers, by_digits, largest, check_9474. (source: search.py lines 1-22)
INFERENCE: No two-digit number can qualify because for a two-digit number 10a + b with a in 1..9 and b in 0..9, the maximum digit-power sum is 9^2 + 9^2 = 162 while the smallest two-digit number is 10, and direct checking of the finite two-digit range shows no equality; more sharply, for each tens digit a the required sum a^2 + b^2 falls below 10a for small a and cannot catch up to 10a + b within b in 0..9. (source: search.py domain 10..99 and arithmetic bounds)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four theorems: 1^3 + 5^3 + 3^3 = 153, 3^3 + 7^3 + 0^3 = 370, 1^4 + 6^4 + 3^4 + 4^4 = 1634, and 5^5 + 4^5 + 7^5 + 4^5 + 8^5 = 54748, each by decide. (source: Main.lean lines 1-8)
INFERENCE: The Lean theorems certify the four named examples computationally but do not prove completeness of the 1..1000000 list; that remains a bounded computational result from search.py. (source: Main.lean and search.py scope)

## Findings

OBSERVATION: The bounded search over 1..1000000 found narcissistic numbers: 1, 2, 3, 4, 5, 6, 7, 8, 9, 153, 370, 371, 407, 1634, 8208, 9474, 54748, 92727, 93084, 548834. (source: search.py output)
OBSERVATION: The count is 20, the largest is 548834, and check_9474 equals 9474. (source: search.py output)
OBSERVATION: by_digits reports counts for lengths 1 through 6 as produced by the script. (source: search.py output)

## Reproduction

OBSERVATION: Run search.py with Python 3 under standard-library-only restrictions; it prints exactly one compact JSON object and reads no files, uses no network, no randomness, and no dynamic code execution. (source: search.py)
OBSERVATION: Compile Main.lean in pinned Mathlib v4.35.0 with import Mathlib.Data.Nat.Basic and lean -DwarningAsError=true; it compiles with no sorry, axioms, unsafe code, or metaprogramming escapes. (source: Main.lean)

## Limitations

UNKNOWN: Whether the search.py list is complete outside 1..1000000 was not examined, because the brief bounds the domain to 1..1000000 inclusive. (source: Paid brief domain limit)
UNKNOWN: The Lean formalization does not mechanically verify that no other numbers in 1..1000000 are narcissistic; that exclusion is empirical from the Python search. (source: Main.lean scope versus search.py output)

## Sources

OBSERVATION: No public web sources were supplied or fetched for this investigation; it is self-contained based on the paid brief and locally authored files. (source: Task instructions and brief)
