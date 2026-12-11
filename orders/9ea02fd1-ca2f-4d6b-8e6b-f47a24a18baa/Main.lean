import Mathlib.Data.Nat.Basic
theorem sphenic_examples : (2 * 3 * 5 = 30) ∧ (3 * 5 * 7 = 105) ∧ (2 * 17 * 29 = 986) ∧ (2 * 2 * 3 * 5 = 60) := by
  have h₁ : 2 * 3 * 5 = 30 := by rfl
  have h₂ : 3 * 5 * 7 = 105 := by rfl
  have h₃ : 2 * 17 * 29 = 986 := by rfl
  have h₄ : 2 * 2 * 3 * 5 = 60 := by rfl
  exact ⟨h₁, h₂, h₃, h₄⟩