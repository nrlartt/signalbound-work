import Mathlib.Data.Nat.Basic
theorem emirp_arithmetic_checks :
    (7 * 13 = 91) ∧ (701 % 7 = 1) ∧ (199 % 3 = 1) ∧ (13 + 31 = 44) := by
  have h₁ : 7 * 13 = 91 := by decide
  have h₂ : 701 % 7 = 1 := by decide
  have h₃ : 199 % 3 = 1 := by decide
  have h₄ : 13 + 31 = 44 := by decide
  exact ⟨h₁, ⟨h₂, ⟨h₃, h₄⟩⟩⟩