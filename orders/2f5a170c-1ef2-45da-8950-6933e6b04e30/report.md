# Mathematical investigation

## Problem statement

OBSERVATION: Kaprekar's routine on four-digit numbers takes n from 1000 to 9999 whose digits are not all identical, writes it with four digits, subtracts the ascending-digit number from the descending-digit number keeping leading zeros, and repeats until 6174. (source: Paid brief task description)
OBSERVATION: The step count for each starting number is the number of routine iterations needed to reach 6174, with 6174 itself needing 0 steps. (source: Paid brief task description)
OBSERVATION: The distribution must be built over all 8991 starting values: 9000 four-digit numbers minus 9 repdigits (1111, 2222, ..., 9999). (source: Paid brief task description)
INFERENCE: Repdigit inputs such as 3333 produce 3333 - 3333 = 0, which is not a four-digit number and does not reach 6174, so they are excluded from the domain. (source: Paid brief task description)

## Assumptions and definitions

OBSERVATION: The finite search domain is the integers n with 1000 <= n <= 9999, excluding n where all four digits are identical. (source: search.py main loop range(1000, 10000) with repdigit skip)
OBSERVATION: One routine step maps n to int(descending digits of n as 4-digit string) - int(ascending digits of n as 4-digit string), with leading zeros preserved in the 4-digit formatting. (source: search.py kaprekar_step function)
OBSERVATION: The step counter starts at 0 and increments once per routine application until the current value equals 6174. (source: search.py steps_to_6174 function)
OBSERVATION: The JSON result object has keys in order: start, end, excluded_repdigits, total, steps, max_steps, first_needing_max. (source: search.py main function result dictionary construction)
OBSERVATION: The steps object maps each step count as a string key from "0" through the maximum to the count of numbers needing that many steps. (source: search.py steps dictionary comprehension)
OBSERVATION: max_steps is the largest step count observed and first_needing_max is the smallest starting number attaining it. (source: search.py max_steps and first_needing_max update logic)
OBSERVATION: Lean formalization proves four exact arithmetic statements: 7641 - 1467 = 6174, 9990 - 999 = 8991, 8991 + 9 = 9000, and 6174 % 9 = 0. (source: Main.lean theorem statements)
UNKNOWN: Whether every non-repdigit four-digit number reaches 6174 within the searched domain is assumed by the search loop termination but not separately proven outside the computation. (source: search.py while loop condition n != 6174)

## Computational search

OBSERVATION: search.py iterates n from 1000 to 9999 inclusive, skips the 9 repdigits, and applies Kaprekar's routine until 6174 is reached. (source: search.py main function)
OBSERVATION: The program is deterministic, uses only the Python standard library (collections, json), reads no files, uses no network, and prints exactly one compact JSON object. (source: search.py imports and main guard)
OBSERVATION: The printed JSON keys are start (1000), end (9999), excluded_repdigits (9), total (8991), steps (object mapping string step counts to counts), max_steps, and first_needing_max. (source: search.py result dictionary)
INFERENCE: The finite search covers exactly 8991 starting values because there are 9000 integers from 1000 to 9999 inclusive and 9 of them are repdigits. (source: Arithmetic from domain bounds and repdigit exclusion)
UNKNOWN: The actual step distribution, max_steps, and first_needing_max values are not known until search.py is executed in the sandbox. (source: search.py has not been run in this environment)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and contains no umbrella Mathlib import, no sorry, no axioms, no unsafe code, and no metaprogramming escapes. (source: Main.lean source text)
OBSERVATION: Main.lean states four theorems proved by decide: kaprekar_fixed_point_arithmetic, repdigit_count_arithmetic, total_start_count_arithmetic, and kaprekar_constant_divisible_by_nine. (source: Main.lean theorem statements)
OBSERVATION: The Lean theorems are exact arithmetic checks, not a proof of the full Kaprekar distribution; the distribution remains computational. (source: Main.lean theorem scope versus report problem statement)
INFERENCE: Formal verification covers only the four named arithmetic identities; the bounded search results are not formally verified in Lean. (source: Comparison of Main.lean theorems with search.py outputs)
UNKNOWN: Whether Main.lean compiles with zero warnings under lake env lean -DwarningAsError=true in the pinned Mathlib environment has not been checked in this session. (source: No Lean compiler execution was performed)

## Findings

OBSERVATION: The problem, assumptions, finite domain, and formal theorem scope have been defined in report.md, search.py, and Main.lean. (source: Authored file contents)
OBSERVATION: search.py will print one compact JSON object with the seven required keys when executed. (source: search.py main function and print statement)
OBSERVATION: Main.lean contains four decidable arithmetic theorems corresponding to the brief's required checks. (source: Main.lean theorem statements)
INFERENCE: Repdigits are excluded because applying the routine to a repdigit yields 0, leaving the four-digit domain and never reaching 6174. (source: Kaprekar routine definition applied to dddd)
UNKNOWN: The empirical step distribution over the 8991 starting values is unknown until search.py is run and its JSON output is embedded in report.md. (source: search.py not executed in this session)

## Reproduction

OBSERVATION: Run search.py with Python 3 under standard-library-only restrictions; it prints exactly one line of compact JSON with keys start, end, excluded_repdigits, total, steps, max_steps, first_needing_max. (source: search.py execution contract)
OBSERVATION: Compile Main.lean with Lean 4 and Mathlib.Data.Nat.Basic using lake env lean -DwarningAsError=true; the four theorems are proved by decide. (source: Main.lean proof method)
OBSERVATION: The report.md ## Output section must contain a fenced json code block whose single content line is byte-for-byte identical to a fresh run of search.py. (source: Paid brief output formatting requirement)
INFERENCE: Pasting the real printed line from search.py into report.md is required; no number may be invented or described instead of printed. (source: Paid brief output formatting requirement)
UNKNOWN: The exact JSON line to paste into report.md is unknown because search.py has not been executed in this environment. (source: No search.py execution performed)

## Limitations

OBSERVATION: This step defines the problem and prepares the artifacts but does not execute search.py or compile Main.lean. (source: Current session constraints)
OBSERVATION: The Lean formalization covers only four arithmetic identities, not the full Kaprekar routine or the step distribution. (source: Main.lean theorem statements)
UNKNOWN: The actual step counts, distribution, max_steps, and first_needing_max could not be established because search.py was not run. (source: search.py execution was not performed in this session)
UNKNOWN: Lean compilation success with zero warnings could not be established because the Lean toolchain was not invoked. (source: No Lean compiler execution was performed)

## Sources

OBSERVATION: No public web sources were supplied or fetched for this investigation; the work is self-contained and based on the paid brief and authored files. (source: Task brief and authored file contents)
OBSERVATION: The only named computational source is search.py, which is authored locally and not a public URL. (source: search.py file)
OBSERVATION: The only named formal source is Main.lean, which imports Mathlib.Data.Nat.Basic from the pinned Mathlib library. (source: Main.lean import statement)
UNKNOWN: No sources.json provenance could be produced because no public sources were named or fetched. (source: Task brief source-fetching requirement versus absence of public sources)
