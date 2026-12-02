import Mathlib.Data.Nat.Basic

def fact : Nat → Nat
| 0 => 1
| (n + 1) => (n + 1) * fact n

theorem fact_one : fact 1 = 1 := by rfl

theorem fact_two : fact 2 = 2 := by rfl

theorem fact_four : fact 4 = 24 := by rfl

theorem fact_five : fact 5 = 120 := by rfl

theorem fact_eight : fact 8 = 40320 := by rfl

theorem factorion_145 : 145 = fact 1 + fact 4 + fact 5 := by rfl

theorem factorion_40585 : 40585 = fact 4 + fact 0 + fact 5 + fact 8 + fact 5 := by rfl

theorem product_consecutive_nat_even (n : Nat) : (n * (n + 1)) % 2 = 0 := by
  have h : n % 2 = 0 ∨ n % 2 = 1 := by omega
  rcases h with h | h
  · rw [Nat.mul_mod, h]
    simp
  · have hn : (n + 1) % 2 = 0 := by omega
    rw [Nat.mul_mod, hn]
    simp