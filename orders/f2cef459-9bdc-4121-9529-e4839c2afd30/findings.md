MODE: source-reading only

# Findings

OBSERVATION: darcyDropKpa returns `frictionFactor * (lengthM / diameterM) * (densityKgM3 * velocityMs * velocityMs / 2)` without dividing by 1000. (source: supplied source text)
OBSERVATION: The comment for darcyDropKpa states the result should be converted from Pa to kPa by dividing by 1000. (source: supplied source text)
INFERENCE: darcyDropKpa therefore returns pascals rather than kilopascals. (source: the two observations above)
OBSERVATION: For frictionFactor=0.02, lengthM=100, diameterM=0.1, densityKgM3=1000, velocityMs=10, the source expression evaluates to 1000000, while the documented conversion would yield 1000. (source: supplied source text)
INFERENCE: The minimal fix for darcyDropKpa is to divide the existing expression by 1000. (source: the comment and return expression in supplied source text)
UNKNOWN: Whether zero or negative diameter, length, density, velocity, or friction factor should be rejected or handled specially could not be established because the supplied source contains no validation logic for those cases. (source: supplied source text)

OBSERVATION: transitSeconds returns `(distanceM / speedMs) / 60`. (source: supplied source text)
OBSERVATION: The comment for transitSeconds states it returns minutes instead of seconds. (source: supplied source text)
INFERENCE: transitSeconds therefore returns minutes rather than seconds. (source: the two observations above)
OBSERVATION: For distanceM=100 and speedMs=10, the source expression evaluates to 10/60, while seconds would be 10. (source: supplied source text)
OBSERVATION: The comment for transitSeconds states it is missing a zero/negative speed guard. (source: supplied source text)
INFERENCE: For speedMs=0, the source expression produces Infinity or NaN rather than a defined error result. (source: the return expression in supplied source text)
INFERENCE: The minimal fix for transitSeconds is to return distanceM / speedMs and reject or otherwise handle speedMs values that are zero or negative. (source: the comment and return expression in supplied source text)
UNKNOWN: The exact error type, message, or sentinel value for invalid speed could not be established because the supplied source does not define it. (source: supplied source text)

OBSERVATION: sealHealthOk returns `pressureBar < minBar || pressureBar > maxBar`. (source: supplied source text)
OBSERVATION: The comment for sealHealthOk states the bounds check is inverted. (source: supplied source text)
INFERENCE: sealHealthOk returns true when pressure is outside the allowed range and false when it is inside, opposite to the intended health check. (source: the return expression and comment in supplied source text)
OBSERVATION: For pressureBar=0.5, minBar=0.35, maxBar=0.85, the source expression evaluates to false, while an in-range health check should evaluate to true. (source: supplied source text)
OBSERVATION: For pressureBar=0.2, minBar=0.35, maxBar=0.85, the source expression evaluates to true, while an out-of-range health check should evaluate to false. (source: supplied source text)
INFERENCE: The minimal fix for sealHealthOk is to return true when pressureBar is within the inclusive bounds, for example `pressureBar >= minBar && pressureBar <= maxBar`. (source: the return expression and comment in supplied source text)
UNKNOWN: Whether the intended bounds are inclusive or exclusive could not be established because the supplied source does not specify boundary behaviour. (source: supplied source text)
