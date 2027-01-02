# Findings

MODE: source-reading only

OBSERVATION: The function accepts poolAmount, participants, and an optional capBps parameter defaulting to 5000. (source: supplied source text)
OBSERVATION: Participants are filtered to those whose volume is finite and strictly greater than zero. (source: supplied source text)
OBSERVATION: totalVol is the sum of volumes among filtered participants. (source: supplied source text)
OBSERVATION: If poolAmount is less than or equal to zero or totalVol is less than or equal to zero, the function returns distributed 0, dust equal to Math.max(0, poolAmount), and an empty payouts array. (source: supplied source text)
OBSERVATION: maxPerUser is calculated as Math.floor((poolAmount * capBps) / 10000). (source: supplied source text)
OBSERVATION: Each payout amount is Math.floor((poolAmount * p.volume) / totalVol), then capped by Math.min(raw, maxPerUser). (source: supplied source text)
OBSERVATION: distributed is the sum of capped payout amounts. (source: supplied source text)
OBSERVATION: dust is poolAmount minus distributed. (source: supplied source text)
OBSERVATION: The returned payouts array contains one object per valid participant, with id from the participant and the capped amount. (source: supplied source text)
INFERENCE: The distributor is proportional by participant volume, with each individual share floored before capping. (source: OBSERVATION: Each payout amount is Math.floor((poolAmount * p.volume) / totalVol), then capped by Math.min(raw, maxPerUser))
INFERENCE: Because each share is floored independently, the sum of payouts may be less than poolAmount even when no cap applies. (source: OBSERVATION: Each payout amount is Math.floor((poolAmount * p.volume) / totalVol), then capped by Math.min(raw, maxPerUser); OBSERVATION: dust is poolAmount minus distributed)
INFERENCE: The default capBps of 5000 means a default maximum of 50 percent of poolAmount per participant before flooring. (source: OBSERVATION: maxPerUser is calculated as Math.floor((poolAmount * capBps) / 10000); OBSERVATION: The function accepts poolAmount, participants, and an optional capBps parameter defaulting to 5000)
UNKNOWN: The source does not specify behaviour for non-array participants, missing id fields, non-numeric poolAmount, or non-finite capBps. (source: supplied source text, which only defines filtering by finite positive volume and arithmetic operations)
UNKNOWN: The source does not specify whether dust can be negative when caps reduce payouts below poolAmount. (source: supplied source text, which defines dust as poolAmount minus distributed without clamping)
UNKNOWN: The source does not specify rounding or precision behaviour for very large numbers beyond JavaScript number semantics. (source: supplied source text, which uses standard arithmetic and Math.floor)