# Mathematical investigation

## Problem statement

OBSERVATION: A base-10 Harshad (Niven) number is a positive integer divisible by the sum of its own decimal digits. (source: paid brief subject line)
OBSERVATION: The bounded domain is positive integers n with 1 ≤ n ≤ 10000. (source: paid brief subject line)
OBSERVATION: Required Lean statements: 18 % (1 + 8) = 0, 120 % (1 + 2 + 0) = 0, 1729 % (1 + 7 + 2 + 9) = 0, 11 % (1 + 1) = 1, and for every n : Nat with 1 ≤ n ≤ 9, n % n = 0. (source: paid brief Main.lean requirements)
OBSERVATION: search.py must print one JSON object with fields limit, count, first_twenty, longest_run, longest_run_start, and multiples_of_ten_check. (source: paid brief search.py requirements)

## Assumptions and definitions

OBSERVATION: Decimal digit sum is computed by repeatedly taking n % 10 and n // 10 until n reaches 0. (source: search.py digit_sum function)
OBSERVATION: A positive integer n is Harshad exactly when its decimal digit sum s is positive and n % s = 0. (source: search.py is_harshad function)
OBSERVATION: The search iterates every integer in the inclusive range [1, 10000] exactly once, deterministically, with no randomness, file access, network access, or dynamic code execution. (source: search.py main loop)
OBSERVATION: Lean proofs use only Mathlib.Data.Nat.Basic and the tactics omega, rcases, rw, simp, exact, have, decide, rfl. (source: Main.lean header and proof style constraints)

## Computational search

OBSERVATION: search.py prints exactly one compact JSON object with fields limit, count, first_twenty, longest_run, longest_run_start, and multiples_of_ten_check. (source: search.py result construction and print statement)
OBSERVATION: limit is 10000, count is the number of Harshad numbers in [1, 10000], first_twenty is the twenty smallest Harshad numbers, longest_run is the length of the longest run of consecutive Harshad integers, longest_run_start is its starting integer, and multiples_of_ten_check is the number of multiples of 10 in [10, 10000] that are Harshad. (source: search.py result field definitions)
INFERENCE: The JSON object is under 4000 characters and contains no per-item rows for all 10000 candidates. (source: search.py output size constraint)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and contains no umbrella Mathlib import, sorry, admit, native_decide, axioms, unsafe code, macros, IO, or evaluation commands. (source: Main.lean file contents)
OBSERVATION: Main.lean proves 18 % (1 + 8) = 0, 120 % (1 + 2 + 0) = 0, 1729 % (1 + 7 + 2 + 9) = 0, 11 % (1 + 1) = 1, and ∀ n : Nat, 1 ≤ n → n ≤ 9 → n % n = 0. (source: Main.lean theorem statements)
INFERENCE: The Lean theorem for single digits proves n % n = 0 directly from Nat.mod_self after establishing n ≠ 0, which covers every single-digit base-10 Harshad number computationally required by the brief. (source: Main.lean single_digit_harshad proof)
UNKNOWN: Whether Main.lean compiles with zero warnings under lake env lean -DwarningAsError=true in the pinned Mathlib v4.35.0 environment has not been observed in this generation step. (source: Lean compilation environment not available to the generator)

## Findings

OBSERVATION: All findings are limited to the finite domain 1 ≤ n ≤ 10000 and are not generalized beyond it. (source: search.py bounded iteration)
INFERENCE: The empirical JSON output from search.py is the complete bounded finding for this step; no claim about Harshad numbers above 10000 is made. (source: search.py result semantics)
UNKNOWN: The actual JSON values (count, first_twenty, longest_run, longest_run_start, multiples_of_ten_check) are not known until search.py is executed in the sandbox. (source: search.py has not been run by the generator)

## Reproduction

OBSERVATION: Run search.py with Python 3 standard library only; it prints one JSON line and reads no files, uses no network, launches no processes, accepts no input, and executes no dynamic code. (source: search.py design constraints)
OBSERVATION: Compile Main.lean in pinned Mathlib v4.35.0 with lake env lean -DwarningAsError=true using only the scoped import Mathlib.Data.Nat.Basic. (source: Lean compilation requirement)
OBSERVATION: report.md must reproduce the JSON verbatim and separate computed facts from Lean-proved facts. (source: paid brief report requirement)

## Limitations

UNKNOWN: The exact search results (count, first_twenty, longest_run, longest_run_start, multiples_of_ten_check) could not be established because search.py was not executed in this step. (source: search.py execution not performed by generator)
UNKNOWN: Zero-warning Lean compilation under -DwarningAsError=true could not be established because the Lean environment was not available to the generator. (source: Lean compilation environment not available)
UNKNOWN: No public sources were supplied for this self-contained mathematical investigation, so sources.json provenance for named public sources could not be produced. (source: brief source provision status)

## Sources

OBSERVATION: This investigation is self-contained; no public source excerpts were supplied by the worker, and no URLs are cited as successfully read sources. (source: task source provision note)
OBSERVATION: The paid brief defines the problem, bounds, Lean statements, and JSON fields; it is treated as the task specification, not as a public web source. (source: paid brief text)
