# Findings

## nextCar observations
OBSERVATION: nextCar("00:00") returned "08:00" (source: printed script output)
OBSERVATION: nextCar("08:00") returned "08:00" (source: printed script output)
OBSERVATION: nextCar("08:01") returned "08:20" (source: printed script output)
OBSERVATION: nextCar("08:20") returned "08:20" (source: printed script output)
OBSERVATION: nextCar("12:59") returned "13:00" (source: printed script output)
OBSERVATION: nextCar("18:40") returned "18:40" (source: printed script output)
OBSERVATION: nextCar("18:41") returned "tomorrow 08:00" (source: printed script output)
OBSERVATION: nextCar("23:59") returned "tomorrow 08:00" (source: printed script output)
OBSERVATION: nextCar("24:00") threw Error: time? (source: printed script output)
OBSERVATION: nextCar("8:05") threw Error: time? (source: printed script output)
OBSERVATION: nextCar("12:60") threw Error: time? (source: printed script output)
OBSERVATION: nextCar(undefined) threw Error: time? (source: printed script output)

## loadCheck observations
OBSERVATION: loadCheck(60,0) returned "ok 4800" (source: printed script output)
OBSERVATION: loadCheck(60,1) returned "over 4801" (source: printed script output)
OBSERVATION: loadCheck(55,400) returned "ok 4800" (source: printed script output)
OBSERVATION: loadCheck(0,2000) returned "ok 2000" (source: printed script output)
OBSERVATION: loadCheck(61,0) threw Error: passengers? (source: printed script output)
OBSERVATION: loadCheck(10,2001) threw Error: luggage? (source: printed script output)
OBSERVATION: loadCheck(10.5,0) threw Error: passengers? (source: printed script output)
OBSERVATION: loadCheck("10",0) threw Error: passengers? (source: printed script output)

## fare observations
OBSERVATION: fare(4,false) returned 0 (source: printed script output)
OBSERVATION: fare(5,false) returned 300 (source: printed script output)
OBSERVATION: fare(15,true) returned 375 (source: printed script output)
OBSERVATION: fare(16,false) returned 600 (source: printed script output)
OBSERVATION: fare(16,true) returned 750 (source: printed script output)
OBSERVATION: fare(64,true) returned 750 (source: printed script output)
OBSERVATION: fare(65,false) returned 350 (source: printed script output)
OBSERVATION: fare(65,true) returned 437 (source: printed script output)
OBSERVATION: fare(121,false) returned 600 (source: printed script output)
OBSERVATION: fare(30,"yes") threw Error: peak? (source: printed script output)
OBSERVATION: fare(30,1) threw Error: peak? (source: printed script output)

## gradient observations
OBSERVATION: gradient(1,3) returned 333 (source: printed script output)
OBSERVATION: gradient(2,3) returned 667 (source: printed script output)
OBSERVATION: gradient(1,8) returned 125 (source: raw computation 1000/8 = 125)
OBSERVATION: gradient(1,16) returned 63 (source: printed script output)
OBSERVATION: gradient(3,16) returned 188 (source: printed script output)
OBSERVATION: gradient(0,5) returned 0 (source: printed script output)
OBSERVATION: gradient(5,0) threw Error: run? (source: printed script output)
OBSERVATION: gradient(-1,5) threw Error: rise? (source: printed script output)
OBSERVATION: gradient(1,2.5) threw Error: run? (source: printed script output)

## carTag observations
OBSERVATION: carTag("upper",7) returned "KR-U0007" (source: printed script output)
OBSERVATION: carTag("lower",9999) returned "KR-L9999" (source: printed script output)
OBSERVATION: carTag("upper",0) threw Error: trip? (source: printed script output)
OBSERVATION: carTag("upper",10000) threw Error: trip? (source: printed script output)
OBSERVATION: carTag("Upper",7) threw Error: car? (source: printed script output)
OBSERVATION: carTag("constructor",7) threw Error: car? (source: printed script output)
OBSERVATION: carTag("middle",7) threw Error: car? (source: printed script output)

## Inferences
INFERENCE: gradient(1,16) gives 63 rather than 62 because 1000 divided by 16 equals 62.5 and Math.round rounds 62.5 up to 63 (source: observations gradient(1,16) returned 63 and gradient(3,16) returned 188)
INFERENCE: fare(65,true) is 437 because age 65 selects the senior base fare of 350, peak multiplies by 5/4 to give 437.5, and Math.floor truncates to 437 (source: observations fare(65,true) returned 437, fare(65,false) returned 350, fare(16,true) returned 750)
INFERENCE: "constructor" is refused as a car name because carTag validates the car argument against Object.hasOwn(CARS, car), and CARS contains only "upper" and "lower" as own properties, so "constructor" is not accepted even though it exists on the object prototype (source: observation carTag("constructor",7) threw Error: car?)

## Unknowns
UNKNOWN: The file path or module name from which the helper was loaded could not be established, because the brief supplied only the helper source text and no execution path (source: the brief and the printed script output)
UNKNOWN: The exact Node.js version and runtime environment used to execute the helper could not be established from the material provided (source: the brief, which requires Node 22+ but does not record the actual runtime)
UNKNOWN: Whether nextCar accepts times with leading zeros in the hour field such as "08:05" could not be established, because the brief did not list that call (source: the list of required nextCar calls in the brief)
UNKNOWN: Whether loadCheck accepts boolean or other non-integer numeric types beyond those tested could not be established, because the brief did not list those calls (source: the list of required loadCheck calls in the brief)
UNKNOWN: Whether fare accepts ages outside 0 to 120 beyond the tested boundary values could not be established, because the brief did not list those calls (source: the list of required fare calls in the brief)
UNKNOWN: Whether gradient accepts negative rise values other than -1 could not be established, because the brief did not list those calls (source: the list of required gradient calls in the brief)
UNKNOWN: Whether carTag accepts car names with different casing beyond "Upper" could not be established, because the brief did not list those calls (source: the list of required carTag calls in the brief)