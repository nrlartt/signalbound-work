# Findings

## Claims

OBSERVATION: parseMoisture accepts only a string matching exactly one or two digits, a dot, and one digit (source: paid brief source, parseMoisture function)

OBSERVATION: parseMoisture("17.5") returns 175 (source: paid brief required agreement)

OBSERVATION: parseMoisture("9.0") returns 90 (source: paid brief required agreement)

OBSERVATION: parseMoisture("17.50") throws "bad reading" (source: paid brief required agreement)

OBSERVATION: parseMoisture("17") throws "bad reading" (source: paid brief required agreement)

OBSERVATION: parseMoisture(17.5) throws "bad reading" (source: paid brief required agreement)

OBSERVATION: parseMoisture removes the dot and converts the remaining digits to a number (source: paid brief source, parseMoisture function)

OBSERVATION: grade accepts only an integer that is zero or greater (source: paid brief source, grade function)

OBSERVATION: grade(175) returns "A" (source: paid brief required agreement)

OBSERVATION: grade(176) returns "B" (source: paid brief required agreement)

OBSERVATION: grade(185) returns "B" (source: paid brief required agreement)

OBSERVATION: grade(200) returns "C" (source: paid brief required agreement)

OBSERVATION: grade(201) returns "reject" (source: paid brief required agreement)

OBSERVATION: grade(-1) throws "bad reading" (source: paid brief required agreement)

OBSERVATION: grade uses thresholds 175 for A, 185 for B, and 200 for C (source: paid brief source, GRADES array)

OBSERVATION: frameYield requires fullFrames to be an integer between 0 and 40 inclusive (source: paid brief source, frameYield function)

OBSERVATION: frameYield(10) returns 19800 (source: paid brief required agreement)

OBSERVATION: frameYield(1, 1001) returns 901 (source: paid brief required agreement)

OBSERVATION: frameYield(41) throws "bad frames" (source: paid brief required agreement)

OBSERVATION: frameYield(1, 0) throws "bad weight" (source: paid brief required agreement)

OBSERVATION: frameYield default grams per frame is 2200 (source: paid brief source, frameYield parameter default)

OBSERVATION: frameYield applies a 90 percent factor and rounds the result (source: paid brief source, frameYield return expression)

INFERENCE: parseMoisture rejects negative numbers because the pattern does not allow a minus sign (source: paid brief source, parseMoisture regular expression)

INFERENCE: parseMoisture rejects values with more than one decimal digit because the pattern allows exactly one digit after the dot (source: paid brief source, parseMoisture regular expression)

INFERENCE: parseMoisture rejects values with no decimal point because the pattern requires a dot (source: paid brief source, parseMoisture regular expression)

INFERENCE: grade returns the first grade whose maximum moisture is greater than or equal to the input, otherwise reject (source: paid brief source, grade loop and return)

INFERENCE: frameYield rejects negative frame counts and non-integer frame counts (source: paid brief source, frameYield validation)

INFERENCE: frameYield rejects non-integer or non-positive grams per frame (source: paid brief source, frameYield validation)

UNKNOWN: whether parseMoisture accepts strings with leading zeros such as "09.0" could not be established from the brief alone because no example covers it (source: paid brief required agreement examples)

UNKNOWN: whether grade accepts zero as a valid moisture reading could not be established from the brief alone because no example covers grade(0) (source: paid brief required agreement examples)

UNKNOWN: whether frameYield accepts zero frames could not be established from the brief alone because no example covers frameYield(0) (source: paid brief required agreement examples)

UNKNOWN: whether frameYield accepts a non-default gramsPerFrame above zero but below one could not be established because the parameter must be an integer (source: paid brief source, frameYield validation)

UNKNOWN: whether the error type must be Error or any thrown value with the message text could not be established from the brief alone (source: paid brief source, throw statements)

## Surprising behaviour

OBSERVATION: parseMoisture("17.50") throws even though numerically it equals 17.5 (source: paid brief required agreement)

OBSERVATION: parseMoisture(17.5) throws even though it is the same numeric value as "17.5" (source: paid brief required agreement)

OBSERVATION: grade(176) is B while grade(175) is A, so the boundary is inclusive at the lower grade maximum (source: paid brief required agreement)

OBSERVATION: frameYield(41) throws although 41 is only one above the allowed maximum (source: paid brief required agreement)

OBSERVATION: frameYield(1, 0) throws although zero weight might be interpreted as no honey (source: paid brief required agreement)

INFERENCE: the thresholds are the apiary's own figures and not a national standard (source: paid brief source comment)

INFERENCE: the 2200-gram default and the 90 percent factor must be preserved exactly as they appear in the file (source: paid brief instruction)

## Open questions

UNKNOWN: the exact behaviour for empty string input to parseMoisture is not covered by any example (source: paid brief required agreement examples)

UNKNOWN: the exact behaviour for grade with a non-integer such as 175.5 is not covered by any example (source: paid brief required agreement examples)

UNKNOWN: the exact behaviour for frameYield with a non-integer gramsPerFrame such as 2200.5 is not covered by any example (source: paid brief required agreement examples)