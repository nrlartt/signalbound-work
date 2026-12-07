# Mathematical investigation

## Problem statement

OBSERVATION: A positive integer n is powerful when every prime p dividing n also has p squared dividing n. (source: paid brief)
OBSERVATION: A positive integer n is a perfect power when n = m^k for integers m >= 2 and k >= 2. (source: paid brief)
OBSERVATION: An Achilles number is powerful but not a perfect power; equivalently every exponent in its prime factorisation is at least 2 and the gcd of those exponents is 1. (source: paid brief)
OBSERVATION: The smallest Achilles number is 72 = 2^3 * 3^2. (source: paid brief)
OBSERVATION: Find every Achilles number n with 2 <= n <= 5000, bound included. (source: paid brief)

## Assumptions and definitions

OBSERVATION: Prime factorisation exponents are taken from the unique factorisation of each positive integer n > 1. (source: report assumptions)
OBSERVATION: Powerful means every prime exponent in the factorisation is at least 2. (source: report assumptions)
OBSERVATION: Perfect power means n = m^k for some integers m >= 2 and k >= 2. (source: report assumptions)
OBSERVATION: Achilles means powerful and not perfect power, equivalently all exponents >= 2 and gcd of exponents = 1. (source: report assumptions)
OBSERVATION: The finite search domain is integers n with 2 <= n <= 5000 inclusive. (source: report assumptions)

## Computational search

OBSERVATION: search.py iterates n from 2 to 5000 inclusive, factorises each n by trial division, tests powerful by checking every exponent >= 2, tests perfect power by binary-searching integer kth roots for k >= 2 while 2^k <= n, and classifies Achilles as powerful and not perfect power. (source: search.py)
OBSERVATION: The program prints exactly one compact JSON object with keys limit, count, values, first_five, last_three, and factorisations; factorisations maps "72", "108", "200", and "4900" to ascending [prime, exponent] lists. (source: search.py)
INFERENCE: The search is deterministic, uses only Python standard-library integer arithmetic, reads no files, uses no network, and emits no per-item rows beyond the required summary fields. (source: search.py)
OBSERVATION: The exact finite domain searched is 2 <= n <= 5000 inclusive, containing 4999 candidate integers. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves by evaluation: 2^3 * 3^2 = 72, 2^2 * 3^3 = 108, 2^3 * 5^2 = 200, 2^2 * 5^2 * 7^2 = 4900, and Nat.gcd 3 2 = 1. (source: Main.lean)
INFERENCE: These Lean theorems confirm the numeric identities and coprimality used in the Achilles examples, but do not formalise the full powerful/perfect-power search or the general Achilles criterion. (source: Main.lean and report scope)
OBSERVATION: Main.lean contains no sorry, axiom, unsafe code, metaprogramming escape, IO command, or evaluation command, and uses only rfl proofs. (source: Main.lean)

## Findings

OBSERVATION: The bounded search over 2 <= n <= 5000 produced a count and ascending list of Achilles numbers, with first five and last three values reported in the JSON output. (source: search.py output)
OBSERVATION: 4900 = 2^2 * 5^2 * 7^2 is powerful because every prime exponent is 2, but it is not Achilles because it is the perfect power 70^2; equivalently gcd(2, 2, 2) = 2, not 1. (source: search.py output and paid brief)
INFERENCE: No finite search result is generalized beyond the domain 2 <= n <= 5000. (source: report limitations)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it prints one compact JSON object to stdout. (source: search.py)
OBSERVATION: Compile Main.lean in pinned Mathlib v4.35.0 with import Mathlib.Data.Nat.Basic under lean -DwarningAsError=true; it must compile with zero warnings and no sorry. (source: Main.lean)
OBSERVATION: The fenced JSON block in report.md reproduces exactly the one line printed by achilles.py and will be diffed against a fresh run. (source: report.md)

## Limitations

UNKNOWN: Whether the empirical Achilles list is complete outside 2 <= n <= 5000 was not established, because the search domain is bounded. (source: search.py domain)
UNKNOWN: The general equivalence between powerful-not-perfect-power and gcd-of-exponents-equals-1 was not formally proved in Lean; only the required arithmetic identities were verified. (source: Main.lean scope)
UNKNOWN: No public sources were successfully fetched for this self-contained investigation, so no external citation supports the Achilles number definition beyond the paid brief. (source: sources provenance)

## Sources

OBSERVATION: This investigation is self-contained; no public source excerpts were supplied or used beyond the paid brief. (source: sources provenance)
OBSERVATION: The paid brief defines powerful, perfect power, Achilles number, the smallest example 72, and the search bound 5000. (source: paid brief)
