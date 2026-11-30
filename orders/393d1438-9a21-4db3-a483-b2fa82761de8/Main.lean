import Mathlib.Data.Nat.Basic
theorem harshad_example_18 : 18 % (1 + 8) = 0 := by
  decide
theorem harshad_example_120 : 120 % (1 + 2 + 0) = 0 := by
  decide
theorem harshad_example_1729 : 1729 % (1 + 7 + 2 + 9) = 0 := by
  decide
theorem harshad_nonexample_11 : 11 % (1 + 1) = 1 := by
  decide
theorem single_digit_harshad (n : Nat) : 1 ≤ n → n ≤ 9 → n % n = 0 := by
  intro h₁ h₂
  have h₃ : n ≠ 0 := by omega
  have h₄ : n % n = 0 := by
    simp [Nat.mod_self]
  exact h₄