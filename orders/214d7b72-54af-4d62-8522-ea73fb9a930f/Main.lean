import Mathlib.Data.Nat.Basic
theorem twelve_abundant_sum : (1 + 2 + 3 + 4 + 6 : ℕ) = 16 := by
  have h : (1 + 2 + 3 + 4 + 6 : ℕ) = 16 := by decide
  exact h

theorem twelve_abundant_gt : (16 : ℕ) > 12 := by
  omega

theorem nine_hundred_forty_five_abundant_sum : (1 + 3 + 5 + 7 + 9 + 15 + 21 + 27 + 35 + 45 + 63 + 105 + 135 + 189 + 315 : ℕ) = 975 := by
  have h : (1 + 3 + 5 + 7 + 9 + 15 + 21 + 27 + 35 + 45 + 63 + 105 + 135 + 189 + 315 : ℕ) = 975 := by decide
  exact h

theorem nine_hundred_forty_five_abundant_gt : (975 : ℕ) > 945 := by
  omega

theorem six_perfect_sum : (1 + 2 + 3 : ℕ) = 6 := by
  have h : (1 + 2 + 3 : ℕ) = 6 := by decide
  exact h

theorem six_not_abundant : ¬ (6 : ℕ) < 6 := by
  intro h
  omega

theorem product_consecutive_nat_even (n : Nat) : (n * (n + 1)) % 2 = 0 := by
  have h : n % 2 = 0 ∨ n % 2 = 1 := by omega
  rcases h with h | h
  · rw [Nat.mul_mod, h]
    simp
  · have hn : (n + 1) % 2 = 0 := by omega
    rw [Nat.mul_mod, hn]
    simp