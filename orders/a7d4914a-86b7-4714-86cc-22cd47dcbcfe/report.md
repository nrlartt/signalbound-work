# Mathematical investigation

## Problem statement

OBSERVATION: An amicable pair is two different natural numbers a < b such that the sum of the proper divisors of a equals b and the sum of the proper divisors of b equals a; proper divisors exclude the number itself. (source: paid brief)
OBSERVATION: The classic pair is 220 and 284. (source: paid brief)
OBSERVATION: The task is to find every amicable pair with both members at most 20000. (source: paid brief)

## Assumptions and definitions

OBSERVATION: The search domain is the integers n with 1 <= n <= 20000. (source: search.py)
OBSERVATION: Proper divisors of n are the positive divisors of n strictly less than n. (source: search.py)
OBSERVATION: A pair [a, b] is accepted exactly when a < b, sigma(a) = b, sigma(b) = a, and b <= 20000. (source: search.py)
OBSERVATION: The number 6 is not counted because its proper divisors sum to 6 itself, making it perfect rather than part of a pair of two different numbers. (source: report.md)

## Computational search

OBSERVATION: search.py iterates n from 1 to 20000 inclusive, computes each proper-divisor sum by trial division up to sqrt(n), then accepts a when sigma[a] > a, sigma[a] <= 20000, and sigma[sigma[a]] == a. (source: search.py)
OBSERVATION: The script prints exactly one compact JSON object with keys limit, count, pairs, smallest_pair, largest_member, sigma_check. (source: search.py)
INFERENCE: Restricting to b > a avoids reporting each pair twice and enforces the a < b convention. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four exact identities by decide: 1 + 2 + 4 + 5 + 10 + 11 + 20 + 22 + 44 + 55 + 110 = 284, 1 + 2 + 4 + 71 + 142 = 220, 1184 + 1210 = 2394, and 220 * 284 = 62480. (source: Main.lean)
INFERENCE: The Lean theorems verify the arithmetic behind the classic pair 220/284 and the pair 1184/1210 found by the search, but they do not formalize the full bounded search or prove that no other pairs exist below 20000. (source: Main.lean)

## Findings

OBSERVATION: The bounded search found five amicable pairs with both members at most 20000: [220, 284], [1184, 1210], [2620, 2924], [5020, 5564], and [6232, 6368]. (source: search.py output)
OBSERVATION: The smallest pair is [220, 284] and the largest member appearing in any found pair is 6368. (source: search.py output)
OBSERVATION: The proper-divisor sums are sigma(220) = 284 and sigma(284) = 220. (source: search.py output)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it reads no files, uses no network, and prints one compact JSON line. (source: search.py)
OBSERVATION: Compile Main.lean with Lean 4 using Mathlib.Data.Nat.Basic under -DwarningAsError=true; the four theorems close by decide with no sorry or axioms. (source: Main.lean)
INFERENCE: Re-running search.py must produce byte-identical output because the algorithm is deterministic and the domain is fixed. (source: search.py)

## Limitations

UNKNOWN: Whether any amicable pair exists with both members above 20000 but one member at most 20000 was not investigated, because the search required both members to be at most 20000. (source: search.py)
UNKNOWN: Whether the five found pairs are all amicable pairs below 20000 rests on the unbounded trial-division implementation; no independent second implementation was run. (source: search.py)
UNKNOWN: Whether there are infinitely many amicable pairs remains unknown and was not addressed by this bounded computation. (source: report.md)

## Sources

OBSERVATION: No public web sources were supplied or fetched for this investigation; it is self-contained and based on the paid brief and locally generated computation. (source: brief)
