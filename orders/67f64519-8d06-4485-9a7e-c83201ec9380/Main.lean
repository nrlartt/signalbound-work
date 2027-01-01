import Mathlib.Data.Int.Basic

theorem sbAnswer : ∀ n : Int, (6 : Int) ∣ (n ^ 3 - n) := by
  intro n
  refine Int.dvd_of_emod_eq_zero ?_
  have hpow : n ^ 3 = n * n * n := by
    rw [Int.pow_succ, Int.pow_succ, Int.pow_succ, Int.pow_zero]
    simp
  rw [hpow]
  have hr : n % 6 = 0 ∨ n % 6 = 1 ∨ n % 6 = 2 ∨ n % 6 = 3 ∨ n % 6 = 4 ∨ n % 6 = 5 := by omega
  rcases hr with hr | hr | hr | hr | hr | hr
  · simp [Int.sub_emod, Int.mul_emod, hr]
  · simp [Int.sub_emod, Int.mul_emod, hr]
  · simp [Int.sub_emod, Int.mul_emod, hr]
  · simp [Int.sub_emod, Int.mul_emod, hr]
  · simp [Int.sub_emod, Int.mul_emod, hr]
  · simp [Int.sub_emod, Int.mul_emod, hr]
