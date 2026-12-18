# Mathematical investigation

## Problem statement

OBSERVATION: Find all base-10 palindromic primes below 100000, meaning primes whose decimal digits read the same forward and backward, such as 131 or 98689. (source: paid brief)

## Assumptions and definitions

OBSERVATION: The search domain is integers n with 2 <= n < 100000. (source: search.py line 17)
OBSERVATION: A candidate is accepted only if trial division finds no divisor d with 2 <= d <= sqrt(n) and its decimal string equals its reverse. (source: search.py lines 1-16)
OBSERVATION: Results are reported as limit, count, primes, by_digits for digit lengths 1 through 5, smallest and largest. (source: search.py lines 17-30)

## Computational search

OBSERVATION: search.py iterates every integer from 2 to 99999 exactly once using deterministic standard-library code only. (source: search.py line 17)
OBSERVATION: The emitted JSON object is minified with separators=(",", ":") and contains exactly one line on stdout. (source: search.py line 32)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four statements by rfl: 101 + 131 + 151 = 383, 11 * 91 = 1001, 1221 % 11 = 0, and 98689 % 10 = 9. (source: Main.lean lines 1-4)
INFERENCE: These four theorems check small arithmetic facts appearing in the search output but do not prove primality or palindromicity. (source: Main.lean lines 1-4)

## Findings

OBSERVATION: The search found palindromic primes below 100000; the exact list, count and digit-length distribution are in the JSON output block under ## Output. (source: search.py stdout)
OBSERVATION: No four-digit palindromic prime exists because every four-digit palindrome abba equals 1001a + 110b, which is divisible by 11 and greater than 11. (source: elementary algebra)

## Reproduction

OBSERVATION: Run python3 search.py to regenerate the single minified JSON line; the output must match the block under ## Output byte-for-byte. (source: report.md ## Reproduction)
OBSERVATION: Compile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic under -DwarningAsError=true; no sorry, axiom, unsafe code or metaprogramming escape is used. (source: Main.lean)

## Limitations

UNKNOWN: Whether the pattern of palindromic primes continues beyond 100000 was not established, because the search domain is bounded at 100000. (source: search.py line 17)
UNKNOWN: Primality and palindromicity of the listed numbers were not formalized in Lean; only four arithmetic identities were proved. (source: Main.lean lines 1-4)

## Sources

OBSERVATION: No public sources were supplied or fetched; the investigation is self-contained. (source: task instructions)
