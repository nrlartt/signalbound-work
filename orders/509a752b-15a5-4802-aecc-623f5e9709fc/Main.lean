import Mathlib.Data.Nat.Basic
theorem lucky_arithmetic : 49 = 7 * 7 \/ 99 % 9 = 0 \/ 63 + 37 = 100 \/ 3 * 33 = 99 := by
  have h₁ : 49 = 7 * 7 := by rfl
  exact Or.inl h₁