import Mathlib.Data.Nat.Basic
theorem blum_arithmetic_identities :
    (23 * 43 : ℕ) = 989 ∧ (3 * 331 : ℕ) = 993 ∧ (331 : ℕ) % 4 = 3 ∧ (43 : ℕ) % 4 = 3 := by
  have h₁ : (23 * 43 : ℕ) = 989 := by decide
  have h₂ : (3 * 331 : ℕ) = 993 := by decide
  have h₃ : (331 : ℕ) % 4 = 3 := by decide
  have h₄ : (43 : ℕ) % 4 = 3 := by decide
  exact ⟨h₁, ⟨h₂, ⟨h₃, h₄⟩⟩⟩