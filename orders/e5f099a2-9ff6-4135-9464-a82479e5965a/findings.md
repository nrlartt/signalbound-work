# Findings

## Claims

OBSERVATION: The module defines GRADES as an array with three entries: A with maxMoistureX10 175, B with maxMoistureX10 185, and C with maxMoistureX10 200 (source: provided source text, GRADES declaration).

OBSERVATION: parseMoisture throws Error("bad reading") when its argument is not a string or does not match /^\d{1,2}\.\d$/ (source: provided source text, parseMoisture function).

OBSERVATION: parseMoisture removes the decimal point from a matching string and returns Number(text.replace(".", "")) (source: provided source text, parseMoisture function).

OBSERVATION: grade throws Error("bad reading") when moistureX10 is not an integer or is less than 0 (source: provided source text, grade function).

OBSERVATION: grade iterates GRADES in order and returns the first grade whose maxMoistureX10 is greater than or equal to moistureX10 (source: provided source text, grade function).

OBSERVATION: grade returns "reject" when moistureX10 exceeds all grade thresholds (source: provided source text, grade function).

OBSERVATION: frameYield throws Error("bad frames") when fullFrames is not an integer or is outside 0 to 40 inclusive (source: provided source text, frameYield function).

OBSERVATION: frameYield throws Error("bad weight") when gramsPerFrame is not an integer or is less than or equal to 0 (source: provided source text, frameYield function).

OBSERVATION: frameYield returns Math.round((fullFrames * gramsPerFrame * 9) / 10) when inputs are valid (source: provided source text, frameYield function).

OBSERVATION: frameYield defaults gramsPerFrame to 2200 when the second argument is omitted (source: provided source text, frameYield parameter default).

INFERENCE: parseMoisture("17.5") returns 175 because the string matches the pattern and removing the dot yields "175" (source: OBSERVATION parseMoisture pattern and transformation).

INFERENCE: parseMoisture("9.0") returns 90 because the string matches the pattern and removing the dot yields "90" (source: OBSERVATION parseMoisture pattern and transformation).

INFERENCE: parseMoisture("17.50") throws "bad reading" because the pattern requires exactly one digit after the dot (source: OBSERVATION parseMoisture pattern).

INFERENCE: parseMoisture("17") throws "bad reading" because the pattern requires a decimal point and exactly one digit after it (source: OBSERVATION parseMoisture pattern).

INFERENCE: parseMoisture(" 17.5") throws "bad reading" because the pattern is anchored at the start and does not permit leading whitespace (source: OBSERVATION parseMoisture pattern).

INFERENCE: parseMoisture(17.5) throws "bad reading" because the argument is a number, not a string (source: OBSERVATION parseMoisture type check).

INFERENCE: grade(175) returns "A" because 175 is less than or equal to grade A's maxMoistureX10 of 175 (source: OBSERVATION grade iteration and GRADES values).

INFERENCE: grade(176) returns "B" because 176 exceeds A's threshold of 175 but is within B's threshold of 185 (source: OBSERVATION grade iteration and GRADES values).

INFERENCE: grade(185) returns "B" because 185 is within B's threshold of 185 (source: OBSERVATION grade iteration and GRADES values).

INFERENCE: grade(200) returns "C" because 200 is within C's threshold of 200 (source: OBSERVATION grade iteration and GRADES values).

INFERENCE: grade(201) returns "reject" because 201 exceeds all grade thresholds (source: OBSERVATION grade iteration and GRADES values).

INFERENCE: grade(0) returns "A" because 0 is an integer greater than or equal to 0 and is within A's threshold (source: OBSERVATION grade validation and iteration).

INFERENCE: grade(17.5) throws "bad reading" because 17.5 is not an integer (source: OBSERVATION grade validation).

INFERENCE: grade(-1) throws "bad reading" because -1 is less than 0 (source: OBSERVATION grade validation).

INFERENCE: frameYield(0) returns 0 because 0 times any weight is 0 (source: OBSERVATION frameYield calculation).

INFERENCE: frameYield(10) returns 19800 because (10 * 2200 * 9) / 10 equals 19800 exactly (source: OBSERVATION frameYield calculation and default weight).

INFERENCE: frameYield(3) returns 5940 because (3 * 2200 * 9) / 10 equals 5940 exactly (source: OBSERVATION frameYield calculation and default weight).

INFERENCE: frameYield(40) returns 79200 because (40 * 2200 * 9) / 10 equals 79200 exactly (source: OBSERVATION frameYield calculation and default weight).

INFERENCE: frameYield(41) throws "bad frames" because 41 exceeds the maximum of 40 (source: OBSERVATION frameYield validation).

INFERENCE: frameYield(-1) throws "bad frames" because -1 is less than 0 (source: OBSERVATION frameYield validation).

INFERENCE: frameYield(1, 0) throws "bad weight" because 0 is not greater than 0 (source: OBSERVATION frameYield weight validation).

INFERENCE: frameYield(1, 1001) returns 901 because (1 * 1001 * 9) / 10 equals 900.9 and Math.round rounds to 901 (source: OBSERVATION frameYield calculation and rounding).

UNKNOWN: The exact error string for parseMoisture when given a non-string such as null or undefined could not be established from the source alone because the source does not show runtime output (source: provided source text only, no execution output).

UNKNOWN: Whether Math.round in frameYield rounds half values up or to even could not be established from the source alone because no execution output was available (source: provided source text only, no execution output).

UNKNOWN: The behaviour of grade when given a non-integer numeric string such as "175" could not be established from the source alone because the source does not show type coercion behaviour at runtime (source: provided source text only, no execution output).