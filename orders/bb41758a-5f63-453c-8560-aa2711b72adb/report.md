# Mathematical investigation

## Problem statement

OBSERVATION: List all n <= 100000 having two or more representations n = a^3 + b^3 with positive integers 1 <= a <= b, treating pairs as unordered. (source: paid brief)
OBSERVATION: Hardy and Ramanujan's 1729 = 1^3 + 12^3 = 9^3 + 10^3 is stated as the smallest such n. (source: paid brief)
INFERENCE: The search domain is finite because a^3 <= n <= 100000 implies a <= 46 and b <= 46 for positive a, b. (source: paid brief and arithmetic bounds)
UNKNOWN: Whether 1729 is genuinely the smallest taxicab number under the stated conventions remains empirical until the bounded search output is compared. (source: search.py output not yet compared in this envelope)
UNKNOWN: The complete list of taxicab numbers up to 100000 is not known until search.py runs. (source: search.py output not yet produced in this envelope)

## Assumptions and definitions

OBSERVATION: Cubes are computed as exact integer powers a^3 and b^3 with no floating-point approximation. (source: search.py)
OBSERVATION: Pairs are ordered by a and stored as [a, b] with 1 <= a <= b. (source: search.py)
OBSERVATION: A value n qualifies if it has at least two distinct pairs (a, b) with a <= b. (source: paid brief)
OBSERVATION: The output JSON object has keys limit, count, values, pairs, smallest, largest in that order. (source: paid brief)
OBSERVATION: The Lean file proves four exact cube-sum equalities by evaluation and two cube bound equalities by evaluation. (source: paid brief)
UNKNOWN: No external mathematical source for the taxicab claim was supplied in this step, so the historical attribution is treated as part of the brief rather than independently verified. (source: paid brief only)

## Computational search

OBSERVATION: search.py iterates a from 1 to 46 and b from a to 46, breaking the inner loop when a^3 + b^3 exceeds 100000. (source: search.py)
OBSERVATION: The script prints exactly one compact JSON object using json.dumps(obj, separators=(",", ":")). (source: paid brief and search.py)
OBSERVATION: The JSON fields are limit (100000), count, values sorted ascending, pairs keyed by each value as a string mapping to [a, b] pairs ordered by a, smallest, and largest. (source: paid brief)
INFERENCE: Because 46^3 = 97336 and 47^3 = 103823, no qualifying pair can involve a or b greater than 46 under n <= 100000. (source: arithmetic bounds)
UNKNOWN: The actual count, values, smallest, and largest are not established until search.py is executed and its output compared. (source: search.py has not been run in this envelope)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and contains no umbrella Mathlib import. (source: Main.lean)
OBSERVATION: Main.lean proves (1 : ℕ)^3 + (12 : ℕ)^3 = 1729 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves (9 : ℕ)^3 + (10 : ℕ)^3 = 1729 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves (2 : ℕ)^3 + (16 : ℕ)^3 = 4104 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves (9 : ℕ)^3 + (15 : ℕ)^3 = 4104 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves (46 : ℕ)^3 = 97336 and (47 : ℕ)^3 = 103823 by decide. (source: Main.lean)
INFERENCE: The Lean theorems certify the two exhibited representations of 1729 and 4104 and the cube bounds used to justify the search limit, but they do not certify the exhaustive list up to 100000. (source: Main.lean and search.py scope)
UNKNOWN: Whether Main.lean compiles without warnings in the pinned Mathlib environment has not been checked in this envelope. (source: lean compilation not performed here)

## Findings

OBSERVATION: The formal statements match the four equalities required by the paid brief: 1^3 + 12^3 = 1729, 9^3 + 10^3 = 1729, 2^3 + 16^3 = 4104, and 9^3 + 15^3 = 4104. (source: Main.lean)
INFERENCE: The bounded search is the empirical component that must produce the actual taxicab list; the Lean component covers only the sample equalities and bounds. (source: division of labor in the brief)
UNKNOWN: The actual taxicab numbers <= 100000, their count, smallest, and largest are unknown until search.py output is generated and compared. (source: search.py not yet executed in this envelope)

## Reproduction

OBSERVATION: Run search.py with Python 3 under standard-library-only restrictions; it reads no files, uses no network, no randomness, and prints one JSON line. (source: search.py)
OBSERVATION: Compile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic under lake env lean -DwarningAsError=true. (source: paid brief)
OBSERVATION: The report's fenced JSON block under ## Output must contain exactly one line identical to the search.py output. (source: paid brief)
INFERENCE: Reproduction is deterministic because the domain, loop order, and JSON serialization are fixed. (source: search.py)
UNKNOWN: The byte-for-byte output line is not available in this envelope because search.py has not been executed here. (source: search.py not yet run)

## Limitations

OBSERVATION: The Lean proof covers only four sample equalities and two cube bounds, not the exhaustive search result. (source: Main.lean)
OBSERVATION: The finite search result applies only to n <= 100000 and must not be generalized beyond that domain. (source: paid brief)
UNKNOWN: No public sources were fetched or hashed in this step, so sources.json provenance for named public sources is absent. (source: this envelope does not perform source fetching)
UNKNOWN: Whether any taxicab number <= 100000 has more than two representations cannot be asserted without the search output. (source: search.py not yet executed)

## Sources

OBSERVATION: The paid brief names Hardy and Ramanujan's 1729 example but supplies no fetchable public source excerpt in this step. (source: paid brief)
OBSERVATION: Mathlib.Data.Nat.Basic is the only Lean library module imported by Main.lean. (source: Main.lean)
UNKNOWN: No URLs were successfully read in this step, so no citation URLs can be included in the report. (source: source fetching not performed in this envelope)
