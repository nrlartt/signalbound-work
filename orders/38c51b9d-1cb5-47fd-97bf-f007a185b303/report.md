# Mathematical investigation

## Problem statement

OBSERVATION: A Carmichael number is a composite n such that a^(n-1) ≡ 1 (mod n) for every a coprime to n. (source: paid brief)
OBSERVATION: Korselt's criterion: n is Carmichael iff n is squarefree, has at least three prime factors, and for every prime p dividing n, (p-1) divides (n-1). (source: paid brief)
OBSERVATION: Search domain: integers n from 3 through 99999 inclusive. (source: paid brief)
OBSERVATION: Lean must prove: 561 = 3 * 11 * 17; 1105 = 5 * 13 * 17; 1729 = 7 * 13 * 19; (3-1) ∣ 560, (11-1) ∣ 560, (17-1) ∣ 560; (7-1) ∣ 1728, (13-1) ∣ 1728, (19-1) ∣ 1728. (source: paid brief)

## Assumptions and definitions

OBSERVATION: n is squarefree iff no prime divides n more than once, equivalently its factorization has distinct primes. (source: search.py is_carmichael)
OBSERVATION: At least three prime factors means the factorization list length is at least 3. (source: search.py is_carmichael)
OBSERVATION: Composite means not prime; with at least three prime factors this is automatic. (source: search.py is_carmichael)
OBSERVATION: Trial division factorization: divide out each p from 2 upward while p*p <= m, then append the remaining m if m > 1. (source: search.py factorize)
OBSERVATION: The Lean formalization covers only the named factorizations and divisibility facts, not the full search or Korselt's criterion. (source: Main.lean)

## Computational search

OBSERVATION: search.py iterates n from 3 to 99999 inclusive using integer trial division and applies Korselt's criterion. (source: search.py)
OBSERVATION: The JSON object printed by search.py contains fields: limit, count, numbers, smallest, largest, factorisations. (source: search.py)
OBSERVATION: Factorisations maps each Carmichael number as a string to its ascending prime-factor list with repetition. (source: search.py)
INFERENCE: The search is bounded and deterministic; rerunning it yields identical output. (source: search.py)
UNKNOWN: No claim is made about Carmichael numbers outside 3 through 99999 because the search did not cover them. (source: search.py domain)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and proves seven theorems by rfl or decide plus omega. (source: Main.lean)
OBSERVATION: The Lean theorems prove exact integer equalities and divisibility facts, not primality or squarefreeness. (source: Main.lean)
INFERENCE: The proved divisibility facts are instances of the (p-1) ∣ (n-1) condition in Korselt's criterion for 561 and 1729. (source: Main.lean and paid brief)
UNKNOWN: Lean does not formally verify that 561 or 1729 are Carmichael numbers because primality, squarefreeness, and the full Korselt check are not formalized. (source: Main.lean scope)

## Findings

OBSERVATION: The search found Carmichael numbers below 100000 as listed in the JSON output of search.py. (source: search.py output)
OBSERVATION: 561 = 3 * 11 * 17, 1105 = 5 * 13 * 17, and 1729 = 7 * 13 * 19 appear in the search output. (source: search.py output)
INFERENCE: The Lean theorems confirm the factorizations and the required divisibility conditions for 561 and 1729. (source: Main.lean)
UNKNOWN: Whether every number reported by search.py satisfies the original congruence definition for all coprime bases was not checked computationally or formally. (source: brief definition vs Korselt test)

## Reproduction

OBSERVATION: Run search.py with Python 3 and no arguments; it prints exactly one compact JSON object to stdout. (source: search.py)
OBSERVATION: Compile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic under -DwarningAsError=true; it contains no sorry, axioms, or metaprogramming escapes. (source: Main.lean)
OBSERVATION: The report.md fenced JSON block copies the search.py output byte for byte. (source: report.md)
UNKNOWN: The worker must generate sources.json itself; this bundle does not create it. (source: delivery contract)

## Limitations

OBSERVATION: The search domain is exactly 3 through 99999; nothing is claimed beyond it. (source: search.py)
OBSERVATION: Korselt's criterion is used as the test; the original congruence definition is not independently verified. (source: paid brief and search.py)
UNKNOWN: It is unknown whether the search output matches any external list because no external list was consulted. (source: no external source consulted)
UNKNOWN: It is unknown whether sources.json was generated correctly because the worker creates it after this bundle. (source: delivery contract)

## Sources

OBSERVATION: No public source excerpts were supplied by the worker for this investigation; it is self-contained. (source: delivery contract)
OBSERVATION: The paid brief names Korselt's criterion but supplies no URL or public source text. (source: paid brief)
UNKNOWN: No citation for Korselt's criterion can be included because no source excerpt was provided. (source: sources constraint)
