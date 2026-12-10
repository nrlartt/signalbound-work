import Mathlib.Data.Nat.Basic
theorem zuckerman_example_115_product : (1 : Nat) * 1 * 5 = 5 := by rfl
theorem zuckerman_example_115_divisible : (115 : Nat) % 5 = 0 := by decide
theorem zuckerman_example_1715_product : (1 : Nat) * 7 * 1 * 5 = 35 := by rfl
theorem zuckerman_example_1715_divisible : (1715 : Nat) % 35 = 0 := by decide
theorem zuckerman_counterexample_13 : (13 : Nat) % 3 = 1 := by decide
theorem product_consecutive_nat_even (n : Nat) : (n * (n + 1)) % 2 = 0 := by
  have h : n % 2 = 0 ∨ n % 2 = 1 := by omega
  rcases h with h | h
  · rw [Nat.mul_mod, h]
    simp
  · have hn : (n + 1) % 2 = 0 := by omega
    rw [Nat.mul_mod, hn]
    simp