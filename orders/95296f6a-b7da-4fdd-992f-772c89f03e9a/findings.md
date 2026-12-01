# findings

## Claims

OBSERVATION: The module defines KINDS with four entries: narrow slotMin 20 gapMin 10, wide slotMin 35 gapMin 15, tug slotMin 50 gapMin 20, unpowered slotMin 40 gapMin 25 (source: supplied module source, KINDS object).

OBSERVATION: parseStamp requires a string matching /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/ and then validates the parsed value by round-tripping through Date.parse and toISOString (source: supplied module source, parseStamp function).

OBSERVATION: clearAt looks up KINDS[kind], throws "unknown kind" if the lookup is missing or Object.hasOwn(KINDS, kind) is false, adds slotMin minutes to the parsed arrival, and returns an ISO string sliced to minutes with a Z suffix (source: supplied module source, clearAt function).

OBSERVATION: waitMinutes looks up KINDS[kind], throws "unknown kind" if the lookup is missing or Object.hasOwn(KINDS, kind) is false, computes parseStamp(nowIso) - parseStamp(arriveIso), throws "before arrival" if negative, subtracts floor(wait / 60) minutes from slotMin, and returns remain if positive else 0 (source: supplied module source, waitMinutes function).

OBSERVATION: earliestNext looks up KINDS[kind], throws "unknown kind" if the lookup is missing or Object.hasOwn(KINDS, kind) is false, adds gapMin minutes to the parsed previous clear time, and returns an ISO string sliced to minutes with a Z suffix (source: supplied module source, earliestNext function).

OBSERVATION: levelLabel throws "bad level" if cm is not an integer or is negative, then returns "short" for cm < 80, "workable" for cm < 140, "full" for cm < 200, and "flood" otherwise (source: supplied module source, levelLabel function).

UNKNOWN: Return value of clearAt("narrow","2027-03-18T09:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of clearAt("wide","2027-03-18T09:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of clearAt("tug","2027-03-18T09:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of clearAt("unpowered","2027-03-18T09:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of clearAt("narrow","2028-02-29T08:30Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value or error of clearAt("Narrow",…) because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value or error of clearAt("toString",…) because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Error message of clearAt("narrow","2027-02-30T09:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Error message of clearAt("narrow","2027-03-18T9:00Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value or error of clearAt("narrow", 202703180900) because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("narrow","2027-03-18T09:00Z","2027-03-18T09:19Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("narrow","2027-03-18T09:00Z","2027-03-18T09:20Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("narrow","2027-03-18T09:00Z","2027-03-18T09:21Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("wide","2027-03-18T09:00Z","2027-03-18T09:10Z") because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("tug", same arrival and now) because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of waitMinutes("unpowered", now one minute before arrival) because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of earliestNext after each of the four clearAt results for 09:00Z because the module was not executed (source: supplied module source only; no runtime output available).

UNKNOWN: Return value of levelLabel at 0, 79, 80, 139, 140, 199, 200, −1 and 1.5 because the module was not executed (source: supplied module source only; no runtime output available).

INFERENCE: "2027-02-30T09:00Z" is rejected because Date.parse produces an invalid date for a non-existent calendar day, so the round-trip check in parseStamp fails and "bad stamp" is thrown (source: supplied module source, parseStamp round-trip validation).

INFERENCE: The code guards against inherited object keys by requiring both a truthy KINDS[kind] lookup and Object.hasOwn(KINDS, kind) before using a kind, so keys inherited from Object.prototype such as toString cannot be accepted as valid kinds (source: supplied module source, clearAt, waitMinutes and earliestNext kind checks).

INFERENCE: clearAt("Narrow",…) would throw "unknown kind" because KINDS contains only lowercase keys and the lookup is case-sensitive (source: supplied module source, KINDS definition and clearAt kind check).

INFERENCE: clearAt("toString",…) would throw "unknown kind" because although KINDS["toString"] resolves to an inherited function, Object.hasOwn(KINDS, "toString") is false (source: supplied module source, clearAt kind check).

INFERENCE: clearAt("narrow", 202703180900) would throw "bad stamp" because parseStamp requires a string and receives a number (source: supplied module source, parseStamp type check).

INFERENCE: waitMinutes("unpowered", now one minute before arrival) would throw "before arrival" because the wait is negative (source: supplied module source, waitMinutes negative-wait check).

INFERENCE: levelLabel(−1) and levelLabel(1.5) would throw "bad level" because −1 is negative and 1.5 is not an integer (source: supplied module source, levelLabel validation).