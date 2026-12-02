import Mathlib.Data.Nat.Basic
theorem five_hundred_sixty_one_factorization : 561 = 3 * 11 * 17 := by rfl
theorem eleven_hundred_five_factorization : 1105 = 5 * 13 * 17 := by rfl
theorem seventeen_hundred_twenty_nine_factorization : 1729 = 7 * 13 * 19 := by rfl
theorem five_hundred_sixty_one_divisibility_3 : (3 : ℕ) - 1 ∣ 560 := by
  have h : 560 % 2 = 0 := by decide
  have h₂ : 2 ∣ 560 := by
    omega
  exact h₂
theorem five_hundred_sixty_one_divisibility_11 : (11 : ℕ) - 1 ∣ 560 := by
  have h : 560 % 10 = 0 := by decide
  have h₂ : 10 ∣ 560 := by
    omega
  exact h₂
theorem five_hundred_sixty_one_divisibility_17 : (17 : ℕ) - 1 ∣ 560 := by
  have h : 560 % 16 = 0 := by decide
  have h₂ : 16 ∣ 560 := by
    omega
  exact h₂
theorem seventeen_hundred_twenty_nine_divisibility_7 : (7 : ℕ) - 1 ∣ 1728 := by
  have h : 1728 % 6 = 0 := by decide
  have h₂ : 6 ∣ 1728 := by
    omega
  exact h₂
theorem seventeen_hundred_twenty_nine_divisibility_13 : (13 : ℕ) - 1 ∣ 1728 := by
  have h : 1728 % 12 = 0 := by decide
  have h₂ : 12 ∣ 1728 := by
    omega
  exact h₂
theorem seventeen_hundred_twenty_nine_divisibility_19 : (19 : ℕ) - 1 ∣ 1728 := by
  have h : 1728 % 18 = 0 := by decide
  have h₂ : 18 ∣ 1728 := by
    omega
  exact h₂