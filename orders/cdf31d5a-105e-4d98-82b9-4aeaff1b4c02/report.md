# Mathematical investigation

## Problem statement

OBSERVATION: JSP-000025 asks whether there is a uniform constant c > 1 such that every integer polynomial with Mahler measure strictly above 1 has Mahler measure at least c. (source: https://github.com/TheJustinSunPrize/awards/blob/main/problems/catalog-0001-0100.md#JSP-000025)
OBSERVATION: Lehmer's 1933 decic polynomial is L(x) = x^10 + x^9 - x^7 - x^6 - x^5 - x^4 - x^3 + x + 1, with coefficient vector [1,1,0,-1,-1,-1,-1,-1,0,1,1] for degrees 10 down to 0. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)
OBSERVATION: MathDB states that the smallest known Mahler measure above 1 is attained by L(x), with M(L) = 1.17628081..., and that Lehmer's conjecture asserts a uniform gap exists. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)

## Assumptions and definitions

OBSERVATION: Mahler measure for P(x) = a_d ∏(x - α_i) is M(P) = |a_d| ∏ max(1, |α_i|), and M(P) ≥ 1 for nonzero P ∈ Z[x]. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)
OBSERVATION: The bounded search domain is monic palindromic polynomials of degree 4 or 6 with all intermediate coefficients in {-1, 0, 1}; roots are sought by bisection on (1, 4). (source: search.py)
OBSERVATION: Lehmer's root is isolated by bisection on (1, 4) with tolerance 1e-14 and validated by |L(lambda)| < 1e-12. (source: search.py)
OBSERVATION: Lean formalization uses only Mathlib.Data.Nat.Basic and proves the elementary theorem (n * (n + 1)) % 2 = 0 for all natural n. (source: Main.lean)

## Computational search

OBSERVATION: search.py prints one compact JSON object with keys problem, lehmer_coeffs, lehmer_palindromic, lehmer_at_0, lehmer_at_1, lehmer_at_minus_1, lehmer_root_12dp, lehmer_residual, deg46_checked, deg46_with_root_gt1, deg46_min_root_6dp. (source: search.py)
OBSERVATION: The search iterates 3^3 + 3^5 = 27 + 243 = 270 monic palindromic polynomials across degrees 4 and 6. (source: search.py)
INFERENCE: Because every polynomial in the bounded degree-4/6 {-1,0,1} domain is monic with constant term 1, any real root strictly above 1 is detected by a sign change on (1, 4) unless the root is exactly at an endpoint; bisection with tolerance 1e-14 approximates it. (source: search.py)
UNKNOWN: The exact JSON stdout of search.py, including deg46_checked, deg46_with_root_gt1, and deg46_min_root_6dp, is not known until the script is executed in the sandbox. (source: search.py)

## Formal verification

OBSERVATION: Main.lean imports only Mathlib.Data.Nat.Basic and defines no polynomial type because Mathlib.Data.Polynomial.Basic is unavailable in the pinned environment. (source: Main.lean)
OBSERVATION: Main.lean proves the general theorem (n * (n + 1)) % 2 = 0 for all n : Nat using only omega, rcases, rw, simp, exact, have, decide, and rfl. (source: Main.lean)
INFERENCE: The Lean theorem establishes an elementary arithmetic fact but does not formalize Lehmer's polynomial or the Mahler-measure gap property, because those require Mathlib.Data.Polynomial.Basic which is not present in the pinned environment. (source: Main.lean)
UNKNOWN: Whether Mathlib.Data.Nat.Basic or another available pinned module can support a formal statement of Lehmer's gap property was not established. (source: Main.lean)

## Findings

OBSERVATION: Lehmer's coefficient vector is palindromic because it equals its reversal. (source: search.py)
OBSERVATION: L(0) = 1, L(1) = -1, and L(-1) = 1 by direct evaluation. (source: search.py)
INFERENCE: The bisection root and residual values are empirical outputs of search.py and are not mathematical proofs of root location or Mahler measure optimality. (source: search.py)
UNKNOWN: Lehmer's conjecture itself remains open; no constant c > 1 is proved or disproved by this bounded computation or Lean formalization. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)

## Reproduction

OBSERVATION: Run `python3 search.py` to regenerate the single compact JSON line; it uses only the Python standard library, reads no files, uses no network, and is deterministic. (source: search.py)
OBSERVATION: Run `lake env lean -DwarningAsError=true Main.lean` to type-check Main.lean in the pinned Mathlib environment. (source: Main.lean)

## Limitations

OBSERVATION: The finite search covers only degrees 4 and 6 with coefficients in {-1, 0, 1}; it says nothing about higher degrees or other coefficient sets. (source: search.py)
OBSERVATION: Bisection gives numerical approximations, not certified algebraic roots or Mahler measures. (source: search.py)
UNKNOWN: Whether a uniform Mahler measure gap constant c > 1 exists is unknown; this step does not prove or refute Lehmer's conjecture. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)
UNKNOWN: Whether the Lean formalization can be extended to state Lehmer's gap property using only available pinned Mathlib modules remains unresolved because Mathlib.Data.Polynomial.Basic is unavailable. (source: Main.lean)

## Sources

OBSERVATION: Source 1: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure defines Mahler measure, states Lehmer's problem, and identifies L(x) with M(L) ≈ 1.17628081. (source: https://mathdb.com/p/t9008ea992b3/lehmer-s-problem-on-the-mahler-measure)
OBSERVATION: Source 2: https://github.com/TheJustinSunPrize/awards/blob/main/problems/catalog-0001-0100.md#JSP-000025 identifies the problem as JSP-000025 and links it to MathDB #315901. (source: https://github.com/TheJustinSunPrize/awards/blob/main/problems/catalog-0001-0100.md#JSP-000025)
