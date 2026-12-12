import Mathlib.Data.Nat.Basic
theorem pow_two_decompositions :
    (998 : ℕ) = 2 ^ 9 + 2 ^ 8 + 2 ^ 7 + 2 ^ 6 + 2 ^ 5 + 2 ^ 2 + 2 ^ 1 ∧
    (1000 : ℕ) = 2 ^ 9 + 2 ^ 8 + 2 ^ 7 + 2 ^ 6 + 2 ^ 5 + 2 ^ 3 ∧
    (255 : ℕ) = 2 ^ 8 - 1 ∧
    (12 : ℕ) = 2 ^ 3 + 2 ^ 2 := by
  have h₁ : (998 : ℕ) = 2 ^ 9 + 2 ^ 8 + 2 ^ 7 + 2 ^ 6 + 2 ^ 5 + 2 ^ 2 + 2 ^ 1 := by decide
  have h₂ : (1000 : ℕ) = 2 ^ 9 + 2 ^ 8 + 2 ^ 7 + 2 ^ 6 + 2 ^ 5 + 2 ^ 3 := by decide
  have h₃ : (255 : ℕ) = 2 ^ 8 - 1 := by decide
  have h₄ : (12 : ℕ) = 2 ^ 3 + 2 ^ 2 := by decide
  exact ⟨h₁, h₂, h₃, h₄⟩