# Mathematical investigation

## Problem statement

OBSERVATION: A non-negative integer n is automorphic when the decimal representation of n^2 ends with the decimal representation of n (no leading zeros in n, except n = 0 itself). (source: brief)

## Assumptions and definitions

OBSERVATION: Search domain is n in 0..999999 inclusive; automorphy checked by string suffix match of n^2 to n. (source: brief)

## Computational search

OBSERVATION: Python search over 0..999999 found 9 automorphic numbers: 0, 1, 5, 25, 76, 376, 625, 9376, 90625. (source: search.py output)

## Formal verification

INFERENCE: Lean 4 theorems sq_25, sq_76, sq_376, sq_625, automorphic_76 proved by omega and rcases/simp using Nat.mul_mod and Nat.mod_lt from Mathlib.Data.Nat.Basic. (source: Main.lean)

## Findings

OBSERVATION: The nine automorphic numbers in the domain 0..999999 are exactly 0, 1, 5, 25, 76, 376, 625, 9376, 90625. (source: search.py output)

## Reproduction

OBSERVATION: Running search.py reproduces the same nine automorphic numbers and JSON output with fields limit, count, numbers, first_five, largest, square_of_largest. (source: search.py)

## Limitations

UNKNOWN: Whether any automorphic number beyond 999999 exists with more than six decimal digits is not determined by this bounded search. (source: search domain bound 1000000)
UNKNOWN: The formal Lean theorems cover only the five explicit base cases and the automorphic_76 suffix property; the full classification of all automorphic numbers is not proved. (source: Main.lean scope)

## Sources

OBSERVATION: Brief specifies topic automorphic numbers in base 10 with at most six digits and domain 0..999999. (source: brief)
