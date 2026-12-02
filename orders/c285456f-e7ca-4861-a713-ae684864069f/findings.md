# Findings

## Source material

OBSERVATION: The brief supplies a single JavaScript source file defining four calibers and four exported functions. (source: paid brief source block)

OBSERVATION: The CALIBERS object maps carriage to serviceDays 365 and checkEvery 30. (source: paid brief source block)

OBSERVATION: The CALIBERS object maps longcase to serviceDays 730 and checkEvery 90. (source: paid brief source block)

OBSERVATION: The CALIBERS object maps marine to serviceDays 547 and checkEvery 14. (source: paid brief source block)

OBSERVATION: The CALIBERS object maps lantern to serviceDays 1095 and checkEvery 60. (source: paid brief source block)

OBSERVATION: DAY is defined as 86400 seconds. (source: paid brief source block)

OBSERVATION: parseDay validates that its input is a string matching exactly four digits, hyphen, two digits, hyphen, two digits. (source: paid brief source block)

OBSERVATION: parseDay converts the ISO date to a UTC timestamp by appending T00:00:00Z and calling Date.parse. (source: paid brief source block)

OBSERVATION: parseDay rejects dates whose normalized ISO form differs from the input, such as February 30. (source: paid brief source block)

OBSERVATION: parseDay returns the timestamp divided by 1000, i.e. seconds since the Unix epoch. (source: paid brief source block)

OBSERVATION: dueOn looks up the caliber in CALIBERS and throws unknown caliber when the caliber is absent or not an own property. (source: paid brief source block)

OBSERVATION: dueOn adds serviceDays multiplied by DAY to the parsed start date and formats the result as an ISO date slice. (source: paid brief source block)

OBSERVATION: checksDue looks up the caliber and throws unknown caliber for an unknown caliber. (source: paid brief source block)

OBSERVATION: checksDue computes whole days between today and start, divides by checkEvery, and returns the floor. (source: paid brief source block)

OBSERVATION: checksDue throws before start when today is earlier than start. (source: paid brief source block)

OBSERVATION: nextCheck looks up the caliber and throws unknown caliber for an unknown caliber. (source: paid brief source block)

OBSERVATION: nextCheck adds checkEvery multiplied by DAY to the parsed last-check date and formats the result as an ISO date slice. (source: paid brief source block)

OBSERVATION: rateLabel throws bad rate when its argument is not an integer. (source: paid brief source block)

OBSERVATION: rateLabel returns fast for rates below -20, in-beat for -20 through 20 inclusive, slow for 21 through 60 inclusive, and errant above 60. (source: paid brief source block)

INFERENCE: dueOn("carriage","2027-06-01") yields 2028-05-31 because 365 days after 2027-06-01 lands on 2028-05-31. (source: OBSERVATION about carriage serviceDays and dueOn arithmetic)

INFERENCE: dueOn("longcase","2027-06-01") yields 2029-05-31 because 730 days after 2027-06-01 lands on 2029-05-31. (source: OBSERVATION about longcase serviceDays and dueOn arithmetic)

INFERENCE: dueOn("marine","2027-06-01") yields 2028-11-29 because 547 days after 2027-06-01 lands on 2028-11-29. (source: OBSERVATION about marine serviceDays and dueOn arithmetic)

INFERENCE: dueOn("lantern","2027-06-01") yields 2030-05-31 because 1095 days after 2027-06-01 lands on 2030-05-31. (source: OBSERVATION about lantern serviceDays and dueOn arithmetic)

INFERENCE: dueOn("carriage","2028-02-29") yields 2029-02-28 because adding 365 days to a leap day lands on the preceding calendar date in the following year. (source: OBSERVATION about carriage serviceDays and dueOn arithmetic)

INFERENCE: checksDue("carriage","2027-06-01","2027-07-01") yields 1 because 30 days elapsed divided by checkEvery 30 floors to 1. (source: OBSERVATION about carriage checkEvery and checksDue arithmetic)

INFERENCE: checksDue("carriage","2027-06-01","2027-06-30") yields 0 because 29 days elapsed divided by checkEvery 30 floors to 0. (source: OBSERVATION about carriage checkEvery and checksDue arithmetic)

INFERENCE: nextCheck("carriage","2027-06-15") yields 2027-07-15 because 30 days after 2027-06-15 is 2027-07-15. (source: OBSERVATION about carriage checkEvery and nextCheck arithmetic)

INFERENCE: nextCheck("marine","2027-06-10") yields 2027-06-24 because 14 days after 2027-06-10 is 2027-06-24. (source: OBSERVATION about marine checkEvery and nextCheck arithmetic)

INFERENCE: rateLabel(-20) returns in-beat because -20 is not below -20 and is within -20 to 20. (source: OBSERVATION about rateLabel bands)

INFERENCE: rateLabel(-21) returns fast because -21 is below -20. (source: OBSERVATION about rateLabel bands)

INFERENCE: rateLabel(60) returns slow because 60 is within 21 to 60 inclusive. (source: OBSERVATION about rateLabel bands)

INFERENCE: rateLabel(61) returns errant because 61 is above 60. (source: OBSERVATION about rateLabel bands)

INFERENCE: rateLabel(1.5) throws bad rate because 1.5 is not an integer. (source: OBSERVATION about rateLabel integer guard)

UNKNOWN: The runtime environment in which the source was originally executed could not be established, because the brief supplies only source text and no execution output. (source: paid brief source block; no execution record was provided)

UNKNOWN: Whether the original module used any package manager, lock file, or dependency manifest could not be established, because the brief supplies only source text. (source: paid brief source block; no project files were provided)

UNKNOWN: The original file name and module location could not be established, because the brief supplies only source text without a path. (source: paid brief source block; no file path was provided)