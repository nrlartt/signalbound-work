import Mathlib.Data.Int.Basic

theorem sbAnswer (n : Int) : 2 ∣ (n ^ 2 + n) := by
  refine Int.dvd_of_emod_eq_zero ?_
  have h : n % 2 = 0 ∨ n % 2 = 1 := by omega
  rcases h with h | h
  · rw [Int.add_emod, Int.pow_succ, Int.pow_one, Int.mul_emod, h]
    simp
  · rw [Int.add_emod, Int.pow_succ, Int.pow_one, Int.mul_emod, h]
    simp
