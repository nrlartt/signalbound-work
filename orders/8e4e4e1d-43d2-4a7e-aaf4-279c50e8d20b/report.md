# Mathematical investigation

## Problem statement

OBSERVATION: A positive integer is pernicious when the number of 1s in its binary representation is prime. (source: paid brief subject line)
OBSERVATION: 3 = 0b11 has two 1s and 2 is prime, so 3 is pernicious. (source: paid brief subject line)
OBSERVATION: 7 = 0b111 has three 1s and 3 is prime, so 7 is pernicious. (source: paid brief subject line)
OBSERVATION: 255 = 0b11111111 has eight 1s and 8 is not prime, so 255 is not pernicious. (source: paid brief subject line)
OBSERVATION: 1000 = 0b1111101000 has six 1s and 6 is not prime, so 1000 is not pernicious. (source: paid brief subject line)
OBSERVATION: 1 has one 1 and 1 is not prime, so 1 is not pernicious. (source: paid brief subject line)
OBSERVATION: Find every pernicious n with 1 <= n <= 1000, inclusive. (source: paid brief subject line)

## Assumptions and definitions

OBSERVATION: popcount(n) is the number of 1 bits in the binary expansion of n. (source: search.py definition)
OBSERVATION: A positive integer n is pernicious iff popcount(n) is a prime number. (source: paid brief subject line)
OBSERVATION: The search domain is the integers n with 1 <= n <= 1000. (source: paid brief subject line)
OBSERVATION: Prime means an integer greater than 1 with no positive divisor other than 1 and itself. (source: search.py is_prime implementation)
OBSERVATION: The Lean file proves four exact binary decomposition identities by computation. (source: Main.lean theorem statement)

## Computational search

OBSERVATION: search.py iterates n from 1 to 1000 inclusive and tests primality of popcount(n). (source: search.py)
OBSERVATION: The JSON object keys are limit, count, values, first_twelve, last_three and popcounts. (source: search.py)
OBSERVATION: popcounts maps "3", "255", "998" and "1000" to their numbers of 1 bits. (source: search.py)
INFERENCE: The program output is the complete empirical result for the bounded domain 1 <= n <= 1000. (source: search.py logic)
UNKNOWN: No claim is made about pernicious numbers outside 1 <= n <= 1000. (source: search.py bounded domain)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic. (source: Main.lean)
OBSERVATION: Main.lean proves 998 = 2^9 + 2^8 + 2^7 + 2^6 + 2^5 + 2^2 + 2^1 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves 1000 = 2^9 + 2^8 + 2^7 + 2^6 + 2^5 + 2^3 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves 255 = 2^8 - 1 by decide. (source: Main.lean)
OBSERVATION: Main.lean proves 12 = 2^3 + 2^2 by decide. (source: Main.lean)
INFERENCE: The Lean theorem verifies the binary decompositions used to explain why 998 qualifies while 255 and 1000 fail. (source: Main.lean and report reasoning)
UNKNOWN: Lean does not formalize the full pernicious list; that remains a computational result from search.py. (source: Main.lean scope)

## Findings

OBSERVATION: 998 has binary decomposition 2^9 + 2^8 + 2^7 + 2^6 + 2^5 + 2^2 + 2^1, hence seven 1 bits, and 7 is prime, so 998 is pernicious. (source: Main.lean identity and search.py popcount)
OBSERVATION: 255 = 2^8 - 1 has eight 1 bits, and 8 is not prime, so 255 is not pernicious. (source: Main.lean identity and search.py popcount)
OBSERVATION: 1000 = 2^9 + 2^8 + 2^7 + 2^6 + 2^5 + 2^3 has six 1 bits, and 6 is not prime, so 1000 is not pernicious. (source: Main.lean identity and search.py popcount)
OBSERVATION: 12 = 2^3 + 2^2 has two 1 bits, and 2 is prime, so 12 is pernicious. (source: Main.lean identity and search.py popcount)
INFERENCE: The complete pernicious list for 1 <= n <= 1000 is the values array printed by search.py. (source: search.py output)

## Reproduction

OBSERVATION: Run python3 search.py to regenerate the single compact JSON object. (source: search.py)
OBSERVATION: Run lake env lean -DwarningAsError=true Main.lean to check the Lean proof with zero warnings. (source: Main.lean)
OBSERVATION: The search domain is exactly 1 <= n <= 1000 inclusive. (source: search.py)
INFERENCE: Re-running search.py must print the same JSON object because the algorithm is deterministic and uses no randomness, files, network, processes, input or dynamic code. (source: search.py constraints)

## Limitations

UNKNOWN: Whether there are infinitely many pernicious numbers is not established by this bounded search. (source: search.py domain 1 <= n <= 1000)
UNKNOWN: The density or asymptotic distribution of pernicious numbers is not established by this bounded search. (source: search.py domain 1 <= n <= 1000)
UNKNOWN: No pernicious status is claimed for any n outside 1 <= n <= 1000. (source: search.py domain 1 <= n <= 1000)

## Sources

OBSERVATION: The paid brief supplied the definition, examples and search bound; no external public source was successfully read. (source: task brief)
OBSERVATION: The investigation is self-contained; search.py uses only the Python standard library and Main.lean imports only Mathlib.Data.Nat.Basic. (source: search.py and Main.lean)
