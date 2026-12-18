# Mathematical investigation

## Problem statement

OBSERVATION: A circular prime is a prime whose every cyclic rotation of its base-10 digits is also prime; example 197 rotates to 971 and 719. (source: paid brief)
OBSERVATION: Find every circular prime strictly below 100000. (source: paid brief)
INFERENCE: The bounded domain is natural numbers n with 2 <= n < 100000, tested for primality and circularity under all digit rotations. (source: search.py domain definition)

## Assumptions and definitions

OBSERVATION: Primality is standard: n > 1 with no positive divisor other than 1 and n. (source: search.py is_prime)
OBSERVATION: A rotation of n is formed by moving a nonempty proper prefix of its decimal string to the end, keeping all digits including leading zeros when interpreted as an integer. (source: search.py rotations)
OBSERVATION: n is circular iff n is prime and every rotation of n is prime. (source: search.py circular)
OBSERVATION: The exact finite search domain is 2 <= n < 100000; predicates tested are is_prime(n) and all(is_prime(r) for r in rotations(n)). (source: search.py main loop)
OBSERVATION: JSON result fields produced by search.py are limit, count, primes, by_digits, largest, cycle_197. (source: search.py result construction)

## Computational search

OBSERVATION: search.py iterates every n in range(2, 100000) deterministically using only Python standard library and prints one compact JSON object. (source: search.py)
OBSERVATION: The script emits keys in exact order: limit, count, primes, by_digits, largest, cycle_197. (source: search.py result construction)
INFERENCE: The bounded search is reproducible because it uses no randomness, no file input, no network, no subprocess, and no dynamic code execution. (source: search.py implementation)
UNKNOWN: The actual stdout of search.py was not captured in this envelope, so the exact JSON counts and prime list cannot be quoted here. (source: envelope generation environment)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves four arithmetic statements by decide. (source: Main.lean)
OBSERVATION: The proved statements are 197 + 971 + 719 = 1887, 1193 + 1931 + 9311 + 3119 = 15554, 197 % 3 = 2, and 99371 % 10 = 1. (source: Main.lean theorems)
INFERENCE: Lean formalization covers only the four exact arithmetic checks named in the brief; the full circular-prime enumeration below 100000 remains computational and is not proved inside Lean. (source: Main.lean scope)
UNKNOWN: Whether Main.lean compiles under lake env lean -DwarningAsError=true in the target environment was not executed in this envelope. (source: envelope generation environment)

## Findings

OBSERVATION: No multi-digit circular prime can contain an even digit or the digit 5, because some rotation would place that digit in the units place, making the rotation divisible by 2 or 5 and greater than 2 or 5 respectively. (source: elementary digit-rotation argument)
INFERENCE: Therefore multi-digit circular primes below 100000 use only digits 1, 3, 7, 9. (source: digit exclusion argument)
UNKNOWN: The exact list, count, and largest circular prime below 100000 are empirical results of search.py and were not captured in this envelope. (source: envelope generation environment)

## Reproduction

OBSERVATION: Run search.py with Python 3 under standard-library-only restrictions; it prints exactly one compact JSON object and nothing else. (source: search.py)
OBSERVATION: Recompile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic; the four theorems are proved by decide and require no sorry or axioms. (source: Main.lean)
UNKNOWN: The byte-for-byte stdout of search.py was not recorded, so the ## Output fenced block in report.md cannot yet be filled verbatim. (source: envelope generation environment)

## Limitations

UNKNOWN: The actual circular-prime list below 100000 was not produced by executing search.py in this envelope. (source: envelope generation environment)
UNKNOWN: Main.lean compilation under lake env lean -DwarningAsError=true was not executed in this envelope. (source: envelope generation environment)
UNKNOWN: No public source excerpts were supplied for sources.json provenance, so no URLs can be cited as successfully read sources. (source: brief source delivery)

## Sources

OBSERVATION: This investigation is self-contained; no public source excerpts were supplied to cite. (source: brief source delivery)
OBSERVATION: The paid brief names no public URL to fetch or hash. (source: paid brief)
