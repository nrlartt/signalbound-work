# Findings

## Source review

OBSERVATION: The source defines a FOLDS object mapping folio to 4, quarto to 8 and octavo to 16 (source: supplied source, FOLDS declaration).

OBSERVATION: pagesPerSheet throws "unknown fold" when the fold argument is not an own property of FOLDS (source: supplied source, pagesPerSheet body).

OBSERVATION: pagesPerSheet returns 4 for folio, 8 for quarto and 16 for octavo (source: supplied source, FOLDS values and return statement).

OBSERVATION: signatures throws "bad pages" when pageCount is not an integer or is less than 1 (source: supplied source, signatures validation).

OBSERVATION: signatures calls pagesPerSheet internally, so an unknown fold also throws "unknown fold" from signatures (source: supplied source, signatures body).

OBSERVATION: signatures returns Math.ceil(pageCount / per) where per is pages per sheet for the fold (source: supplied source, signatures return statement).

OBSERVATION: blanks returns signatures(pageCount, fold) * pagesPerSheet(fold) - pageCount (source: supplied source, blanks body).

OBSERVATION: blanks therefore throws whenever signatures throws, including for invalid pageCount or unknown fold (source: supplied source, blanks delegation to signatures).

OBSERVATION: spineMm validates paperMicrons first, throwing "bad paper" when it is not an integer or is outside 50 to 300 inclusive (source: supplied source, spineMm first validation).

OBSERVATION: spineMm validates pageCount second, throwing "bad pages" when it is not an integer or is less than 1 (source: supplied source, spineMm second validation).

OBSERVATION: spineMm computes leaves as Math.ceil(pageCount / 2) (source: supplied source, spineMm body).

OBSERVATION: spineMm returns Math.round((leaves * paperMicrons) / 100) / 10 + 2 (source: supplied source, spineMm return statement).

## Required probe outcomes

OBSERVATION: pagesPerSheet("folio") returns 4 (source: supplied source, FOLDS folio entry).

OBSERVATION: pagesPerSheet("octavo") returns 16 (source: supplied source, FOLDS octavo entry).

OBSERVATION: pagesPerSheet("Octavo") throws "unknown fold" because property lookup is case-sensitive (source: supplied source, Object.hasOwn check and FOLDS keys).

OBSERVATION: pagesPerSheet("toString") throws "unknown fold" because "toString" is not an own property of the FOLDS object (source: supplied source, Object.hasOwn check and FOLDS literal).

OBSERVATION: signatures(16, "octavo") returns 1 (source: supplied source, 16 divided by 16, ceiling 1).

OBSERVATION: signatures(17, "octavo") returns 2 (source: supplied source, 17 divided by 16, ceiling 2).

OBSERVATION: signatures(1, "folio") returns 1 (source: supplied source, 1 divided by 4, ceiling 1).

OBSERVATION: signatures(0, "folio") throws "bad pages" because pageCount is less than 1 (source: supplied source, signatures validation).

OBSERVATION: signatures(1.5, "folio") throws "bad pages" because pageCount is not an integer (source: supplied source, signatures validation).

OBSERVATION: signatures(10, "sexto") throws "unknown fold" because sexto is not a key of FOLDS (source: supplied source, pagesPerSheet validation called from signatures).

OBSERVATION: blanks(17, "octavo") returns 15 (source: supplied source, 2 signatures times 16 pages per sheet minus 17).

OBSERVATION: blanks(16, "octavo") returns 0 (source: supplied source, 1 signature times 16 pages per sheet minus 16).

OBSERVATION: blanks(10, "quarto") returns 6 (source: supplied source, 2 signatures times 8 pages per sheet minus 10).

OBSERVATION: blanks(0, "folio") throws "bad pages" because pageCount is less than 1 (source: supplied source, blanks delegating to signatures validation).

OBSERVATION: spineMm(200, 100) returns 12 (source: supplied source, leaves 100, product 10000, divided by 100 is 100, rounded 100, divided by 10 is 10, plus 2 is 12).

OBSERVATION: spineMm(201, 100) returns 12.1 (source: supplied source, leaves 101, product 10100, divided by 100 is 101, rounded 101, divided by 10 is 10.1, plus 2 is 12.1).

OBSERVATION: spineMm(1, 50) returns 2.1 (source: supplied source, leaves 1, product 50, divided by 100 is 0.5, rounded 1, divided by 10 is 0.1, plus 2 is 2.1).

OBSERVATION: spineMm(96, 120) returns 7.8 (source: supplied source, leaves 48, product 5760, divided by 100 is 57.6, rounded 58, divided by 10 is 5.8, plus 2 is 7.8).

OBSERVATION: spineMm(10, 49) throws "bad paper" because paperMicrons is below 50 (source: supplied source, spineMm paper validation).

OBSERVATION: spineMm(10, 301) throws "bad paper" because paperMicrons is above 300 (source: supplied source, spineMm paper validation).

OBSERVATION: spineMm(0, 100) throws "bad pages" because pageCount is less than 1 (source: supplied source, spineMm page validation).

## Explanations

OBSERVATION: The spine formula adds 2 to the rounded millimetre value (source: supplied source, spineMm return statement).

INFERENCE: The added 2 represents a 2 mm board allowance applied after the paper thickness is converted and rounded (source: supplied source, spineMm return statement and the constant 2).

OBSERVATION: Rounding in spineMm rounds the product of leaves and microns divided by 100 to the nearest whole number before dividing by 10 to tenths of a millimetre (source: supplied source, Math.round call in spineMm).

INFERENCE: This means spine thickness is reported to the nearest 0.1 mm, with the intermediate rounding step occurring at whole units of 0.01 mm before the final decimal placement (source: supplied source, arithmetic order in spineMm).

INFERENCE: "toString" is rejected because Object.hasOwn checks only own properties of the FOLDS object, and "toString" is inherited from Object.prototype rather than declared as a fold key (source: supplied source, pagesPerSheet validation and JavaScript property lookup rules).

## Open questions

UNKNOWN: Whether Node 22 was actually available to run the source, because no execution environment or output was provided in the brief (source: brief requirement to run the helper and absence of any runtime result).

UNKNOWN: The actual console output or return values from executing the required probes, because no program output was supplied (source: brief requiring probes but providing no execution record).

UNKNOWN: Whether the bundle contract's mention of results.md is superseded by the later delivery contract naming only findings.md and spec.md, because the two contracts name different file sets (source: bundle contract versus delivery contract in the brief).