# Specification

## Interfaces

sowIndoors(cropName, lastFrostDate)
plantOut(cropName, lastFrostDate)
traysNeeded(seedCount, cellsPerTray, sparePercent)
packetVerdict(cropName, harvestYear, currentYear)
packetCode(cropName, harvestYear, lotNumber)

## Data model

Crop records contain indoor weeks, outdoor day offset, and shelf life in years.
Valid crops are lettuce, bean, squash and pepper.
Valid tray cell counts are 24, 40 and 60.
Seed counts must be whole numbers from 1 to 50000 inclusive.
Spare percentages must be whole numbers from 0 to 100 inclusive.
Harvest years and current years must be whole numbers.
Harvest year must not be later than current year for packet verdict.
Harvest year must be from 2000 to 2099 inclusive for packet code.
Lot numbers must be whole numbers from 1 to 999 inclusive.
Dates must be ISO calendar dates in YYYY-MM-DD form with two-digit month and day.

## Requirements

1. sowIndoors returns the ISO date that is the crop's indoor weeks before the last frost date.
2. plantOut returns the ISO date that is the crop's outdoor day offset after the last frost date.
3. Negative outdoor day offsets move the planting date earlier than the last frost.
4. traysNeeded returns the ceiling of seed count times one hundred plus spare percent, divided by one hundred, divided by cells per tray.
5. packetVerdict returns fresh when the age in whole years is less than shelf life.
6. packetVerdict returns test first when the age equals shelf life.
7. packetVerdict returns retire when the age exceeds shelf life.
8. packetCode returns a three-letter uppercase crop prefix, a two-digit year, and a three-digit lot separated by hyphens.
9. Crop names are matched exactly and are case-sensitive.
10. Crop names that are not valid crop keys are rejected.
11. Dates that do not match the required digit pattern or that do not represent real calendar days are rejected.
12. Non-integer seed counts, seed counts outside the allowed range, invalid cell counts, and spare percentages outside the allowed range are rejected.
13. Non-integer years, harvest years later than current years, harvest years outside the code range, and lot numbers outside the allowed range are rejected.

## Formats

Input dates are strings in YYYY-MM-DD format.
Output dates are strings in YYYY-MM-DD format.
Verdicts are the words fresh, test first or retire.
Packet codes are in the form CCC-YY-LLL where CCC is the crop prefix, YY is the year modulo 100 zero-padded to two digits, and LLL is the lot zero-padded to three digits.

## Errors

Invalid crop names produce an error indicating the crop is not recognised.
Invalid dates produce an error indicating the date is not recognised.
Invalid seed counts produce an error indicating the seed count is not recognised.
Invalid cell counts produce an error indicating the cells are not recognised.
Invalid spare percentages produce an error indicating the spare percentage is not recognised.
Invalid years produce an error indicating the year is not recognised.
Invalid lot numbers produce an error indicating the lot is not recognised.

## Test cases

sowIndoors lettuce with last frost 2027-04-20 returns 2027-03-23.
sowIndoors pepper with last frost 2027-04-20 returns 2027-02-24.
sowIndoors squash with last frost 2028-03-10 returns 2028-02-07.
sowIndoors bean with last frost 2028-03-05 returns 2028-02-19.
sowIndoors pepper with last frost 2028-04-02 returns 2028-02-06.
sowIndoors with date 2027-02-30 is rejected.
sowIndoors with date 2027-2-3 is rejected.
sowIndoors with crop Pepper is rejected.
sowIndoors with crop toString is rejected.
sowIndoors with undefined date is rejected.
plantOut lettuce with last frost 2027-04-20 returns 2027-04-06.
plantOut bean with last frost 2027-04-20 returns 2027-04-27.
plantOut squash with last frost 2027-12-20 returns 2028-01-03.
plantOut pepper with last frost 2028-02-10 returns 2028-03-03.
plantOut lettuce with last frost 2028-03-05 returns 2028-02-19.
traysNeeded 100 seeds, 24 cells, 0 percent spare returns 5.
traysNeeded 100 seeds, 24 cells, 20 percent spare returns 6.
traysNeeded 500 seeds, 40 cells, 10 percent spare returns 14.
traysNeeded 1 seed, 60 cells, 0 percent spare returns 1.
traysNeeded 50000 seeds, 60 cells, 100 percent spare returns 1667.
traysNeeded with seed count 0 is rejected.
traysNeeded with seed count 50001 is rejected.
traysNeeded with seed count 10.5 is rejected.
traysNeeded with 48 cells is rejected.
traysNeeded with 101 percent spare is rejected.
traysNeeded with 2.5 percent spare is rejected.
packetVerdict lettuce harvested 2024 in year 2026 returns fresh.
packetVerdict lettuce harvested 2023 in year 2026 returns test first.
packetVerdict lettuce harvested 2022 in year 2026 returns retire.
packetVerdict pepper harvested 2025 in year 2026 returns fresh.
packetVerdict pepper harvested 2024 in year 2026 returns retire.
packetVerdict squash harvested 2021 in year 2026 returns fresh.
packetVerdict squash harvested 2020 in year 2026 returns test first.
packetVerdict bean harvested 2026 in year 2026 returns fresh.
packetVerdict bean harvested 2027 in year 2026 is rejected.
packetVerdict bean harvested 2020.5 in year 2026 is rejected.
packetCode bean 2024 lot 7 returns BEAN-24-007.
packetCode lettuce 2009 lot 123 returns LET-09-123.
packetCode squash 2000 lot 999 returns SQU-00-999.
packetCode pepper 2099 lot 1 returns PEP-99-001.
packetCode bean 1999 lot 7 is rejected.
packetCode bean 2100 lot 7 is rejected.
packetCode bean 2024 lot 0 is rejected.
packetCode bean 2024 lot 1000 is rejected.
packetCode bean 2024 lot 7.5 is rejected.
packetCode kale 2024 lot 7 is rejected.