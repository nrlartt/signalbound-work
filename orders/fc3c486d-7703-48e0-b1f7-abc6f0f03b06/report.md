# Mathematical investigation

## Problem statement

OBSERVATION: A base-10 Keith number with k digits is defined by starting a sequence from its k digits in order and repeatedly appending the sum of the previous k terms; n is Keith if n appears in that sequence. (source: paid brief)
OBSERVATION: Single-digit numbers are excluded and the bounded search domain is n from 10 to 99999 inclusive. (source: paid brief)
OBSERVATION: The brief supplies the examples 14 -> 1, 4, 5, 9, 14, 19 -> 1, 9, 10, 19, 28 -> 2, 8, 10, 18, 28, and the 197 continuation 1, 9, 7, 17, 33, 57. (source: paid brief)

## Assumptions and definitions

OBSERVATION: Digits are taken in base 10 in their natural left-to-right order. (source: paid brief)
OBSERVATION: The recurrence uses exactly the previous k terms, where k is the number of decimal digits of n. (source: paid brief)
OBSERVATION: A number is counted as Keith only when the generated sequence reaches n exactly; overshooting n means n is not Keith. (source: paid brief)
OBSERVATION: All arithmetic in the search is integer arithmetic with no floating-point operations. (source: paid brief)

## Computational search

OBSERVATION: search.py iterates every integer n in [10, 99999], builds its digit sequence by summing the previous k terms until the last term is at least n, and records n when the last term equals n. (source: search.py)
OBSERVATION: The program prints one compact JSON object with keys limit, count, numbers, first_five, largest and sequences; sequences maps the first five Keith numbers as strings to their full term lists ending at the number. (source: search.py)
INFERENCE: The JSON output is the empirical result of the bounded search and is not generalized beyond n <= 99999. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves the required additive steps by computation: 1 + 4 = 5, 4 + 5 = 9, 5 + 9 = 14; 1 + 9 = 10, 9 + 10 = 19; 2 + 8 = 10, 8 + 10 = 18, 10 + 18 = 28; 1 + 9 + 7 = 17, 9 + 7 + 17 = 33, 7 + 17 + 33 = 57. (source: Main.lean)
INFERENCE: These Lean theorems verify the short additive prefixes named in the brief but do not prove that any number is a Keith number over the full bounded domain. (source: Main.lean)
UNKNOWN: Main.lean contains no formal proof of the full Keith-number predicate or of the search results; that remains computational and empirical. (source: Main.lean)

## Findings

OBSERVATION: The search found Keith numbers in [10, 99999]; the exact list, count, largest value, and first five sequences are in the JSON object printed by search.py and reproduced in report.md. (source: search.py)
INFERENCE: All reported Keith-number findings are limited to the searched domain 10 <= n <= 99999 and say nothing about larger integers. (source: search.py)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it reads no files, uses no network, and prints exactly one compact JSON object. (source: search.py)
OBSERVATION: Compile Main.lean in the pinned Mathlib environment with import Mathlib.Data.Nat.Basic; the ten theorems close by reflexivity and require no sorry, axiom, or metaprogramming escape. (source: Main.lean)
OBSERVATION: report.md contains a fenced block reproducing the JSON printed by search.py byte for byte. (source: report.md)

## Limitations

UNKNOWN: Whether there are Keith numbers greater than 99999 was not investigated because the search domain is bounded by the brief. (source: search.py)
UNKNOWN: No formal Lean proof establishes the completeness or correctness of the search program; only the named additive steps are formally proved. (source: Main.lean)
UNKNOWN: The asymptotic density or infinitude of base-10 Keith numbers is unknown from this bounded computation. (source: search.py)

## Sources

OBSERVATION: The investigation is self-contained; the problem statement, examples, domain, and output contract come from the paid brief, and no public web sources were used. (source: paid brief)
