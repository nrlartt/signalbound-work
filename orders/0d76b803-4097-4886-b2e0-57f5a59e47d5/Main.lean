import Mathlib.Data.Nat.Basic
theorem two_squares_checks :
    (18 * 18 + 1 * 1 : ℕ) = 325 ∧
    (22 * 22 + 4 * 4 : ℕ) = 500 ∧
    (7 * 7 + 1 * 1 : ℕ) = 50 ∧
    (21 % 4 : ℕ) = 1 := by
  have h₁ : (18 * 18 + 1 * 1 : ℕ) = 325 := by decide
  have h₂ : (22 * 22 + 4 * 4 : ℕ) = 500 := by decide
  have h₃ : (7 * 7 + 1 * 1 : ℕ) = 50 := by decide
  have h₄ : (21 % 4 : ℕ) = 1 := by decide
  exact ⟨h₁, h₂, h₃, h₄⟩