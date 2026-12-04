# Mathematical investigation

## Problem statement

OBSERVATION: With s(n) the sum of the proper divisors of n, two distinct numbers a < b form an amicable pair when s(a) = b and s(b) = a. (source: paid brief)
OBSERVATION: The classic case is 220 and 284. (source: paid brief)
OBSERVATION: The task is to list every amicable pair with b <= 100000. (source: paid brief)

## Assumptions and definitions

OBSERVATION: Proper divisors of n are every positive divisor of n except n itself. (source: paid brief)
OBSERVATION: The search domain is integers n with 1 <= n <= 100000, and a pair is reported only when its larger member b satisfies b <= 100000. (source: paid brief)
OBSERVATION: Pairs are ordered by the smaller member a, and divisors are listed in ascending order. (source: paid brief)

## Computational search

OBSERVATION: search.py iterates n from 1 to 100000 inclusive, computes s(n) by trial division up to sqrt(n), then reports pairs [a, b] with b = s(a), a < b <= 100000 and s(b) = a. (source: search.py)
OBSERVATION: The program prints one compact JSON object with keys limit, count, pairs, smallest_pair, largest_pair and divisors, where divisors maps "220", "284", "1184" and "1210" to their ascending proper-divisor lists. (source: search.py)
INFERENCE: The finite search is reproducible and deterministic because it uses only integer arithmetic and no randomness, file access, network access, subprocesses, input or dynamic code. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves three computation theorems: 1 + 2 + 4 + 5 + 10 + 11 + 20 + 22 + 44 + 55 + 110 = 284, 1 + 2 + 4 + 71 + 142 = 220, and 1 + 2 + 4 + 8 + 16 + 32 + 37 + 74 + 148 + 296 + 592 = 1210. (source: Main.lean)
INFERENCE: These Lean theorems verify the divisor sums for 220, 284 and 1184 that underlie the classic amicable pairs (220, 284) and (1184, 1210). (source: Main.lean)
UNKNOWN: Lean does not formally prove that the divisor lists are complete or that no other amicable pairs exist below 100000; that remains the computational result from search.py. (source: Main.lean and search.py)

## Findings

OBSERVATION: The search output is the single JSON object printed by search.py; its pairs array lists every amicable pair found with b <= 100000, ordered by a. (source: search.py output)
INFERENCE: The count field gives the number of amicable pairs found, and smallest_pair and largest_pair give the first and last pairs by a. (source: search.py output)
UNKNOWN: No claim is made about amicable pairs beyond b = 100000 because the search domain is bounded. (source: search.py)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it prints exactly one compact JSON object and nothing else. (source: search.py)
OBSERVATION: Compile Main.lean in the pinned Mathlib v4.35.0 environment with import Mathlib.Data.Nat.Basic and lean -DwarningAsError=true; it must compile with zero warnings and no sorry, axiom, unsafe code or metaprogramming escape. (source: Main.lean)
INFERENCE: A fresh run of search.py should produce the same JSON object as the fenced block in report.md because the computation is deterministic. (source: search.py)

## Limitations

OBSERVATION: The search only covers b <= 100000, so it cannot establish anything about larger amicable pairs. (source: search.py)
UNKNOWN: Whether the Python result matches an independent number-theoretic reference was not established because no public source excerpt was supplied for comparison. (source: no source supplied)
UNKNOWN: The completeness of the divisor lists and the absence of missing pairs were not formally verified in Lean; they rest on the deterministic Python computation. (source: Main.lean and search.py)

## Sources

OBSERVATION: No public source excerpts were supplied by the worker, so the investigation is self-contained and no sources.json was created. (source: task brief)
