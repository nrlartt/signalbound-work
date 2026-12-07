# Skerrow Point keeper's helper behaviour findings

## lightOn observations

OBSERVATION: lightOn("Fl(3) 10s", 0) printed lightOn("Fl(3) 10s", 0) => true (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 1) printed lightOn("Fl(3) 10s", 1) => true (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 4) printed lightOn("Fl(3) 10s", 4) => true (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 5) printed lightOn("Fl(3) 10s", 5) => false (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 6) printed lightOn("Fl(3) 10s", 6) => false (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 10) printed lightOn("Fl(3) 10s", 10) => true (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 14) printed lightOn("Fl(3) 10s", 14) => false (source: script output)
OBSERVATION: lightOn("Oc(2) 6s", 0) printed lightOn("Oc(2) 6s", 0) => false (source: script output)
OBSERVATION: lightOn("Oc(2) 6s", 1) printed lightOn("Oc(2) 6s", 1) => false (source: script output)
OBSERVATION: lightOn("Oc(2) 6s", 2) printed lightOn("Oc(2) 6s", 2) => true (source: script output)
OBSERVATION: lightOn("Oc(2) 6s", 4) printed lightOn("Oc(2) 6s", 4) => true (source: script output)
OBSERVATION: lightOn("Oc(1) 2s", 3) printed lightOn("Oc(1) 2s", 3) => true (source: script output)
OBSERVATION: lightOn("Fl(0) 10s", 1) threw Error: groups? (source: script output)
OBSERVATION: lightOn("Fl(4) 7s", 1) threw Error: period? (source: script output)
OBSERVATION: lightOn("Fl(4) 8s", 6) printed lightOn("Fl(4) 8s", 6) => true (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", 2.5) threw Error: t? (source: script output)
OBSERVATION: lightOn("Fl(3) 10s", -1) threw Error: t? (source: script output)
OBSERVATION: lightOn("fl(3) 10s", 0) threw Error: pattern? (source: script output)
OBSERVATION: lightOn("Fl(3) 100s", 0) threw Error: period? (source: script output)
OBSERVATION: lightOn("Fl(12) 30s", 0) threw Error: pattern? (source: script output)

## watchFor observations

OBSERVATION: watchFor("2027-01-01T00:00Z") printed watchFor("2027-01-01T00:00Z") => ANNA 00-04 (source: script output)
OBSERVATION: watchFor("2027-01-01T03:59Z") printed watchFor("2027-01-01T03:59Z") => ANNA 00-04 (source: script output)
OBSERVATION: watchFor("2027-01-01T04:00Z") printed watchFor("2027-01-01T04:00Z") => BRAM 04-08 (source: script output)
OBSERVATION: watchFor("2027-01-01T23:30Z") printed watchFor("2027-01-01T23:30Z") => CORA 20-24 (source: script output)
OBSERVATION: watchFor("2027-01-02T00:00Z") printed watchFor("2027-01-02T00:00Z") => CORA 00-04 (source: script output)
OBSERVATION: watchFor("2028-02-29T12:00Z") printed watchFor("2028-02-29T12:00Z") => ANNA 12-16 (source: script output)
OBSERVATION: watchFor("2027-02-29T12:00Z") threw Error: stamp? (source: script output)
OBSERVATION: watchFor("2027-01-01T24:00Z") threw Error: stamp? (source: script output)
OBSERVATION: watchFor("2027-01-01 00:00Z") threw Error: stamp? (source: script output)
OBSERVATION: watchFor(undefined) threw Error: stamp? (source: script output)

## oilDays observations

OBSERVATION: oilDays(100,12) printed oilDays(100,12) => 10 (source: script output)
OBSERVATION: oilDays(0,8) printed oilDays(0,8) => 0 (source: script output)
OBSERVATION: oilDays(5000,16) printed oilDays(5000,16) => 390 (source: script output)
OBSERVATION: oilDays(5000,6) printed oilDays(5000,6) => 1041 (source: script output)
OBSERVATION: oilDays(96,12) printed oilDays(96,12) => 9 (source: script output)
OBSERVATION: oilDays(95,12) printed oilDays(95,12) => 9 (source: script output)
OBSERVATION: oilDays(5001,12) threw Error: litres? (source: script output)
OBSERVATION: oilDays(100,5) threw Error: hours? (source: script output)
OBSERVATION: oilDays(100,17) threw Error: hours? (source: script output)
OBSERVATION: oilDays(100.5,12) threw Error: litres? (source: script output)
OBSERVATION: oilDays("100",12) threw Error: litres? (source: script output)

## fogSignal observations

OBSERVATION: fogSignal(0) printed fogSignal(0) => 30s (source: script output)
OBSERVATION: fogSignal(999) printed fogSignal(999) => 30s (source: script output)
OBSERVATION: fogSignal(1000) printed fogSignal(1000) => 60s (source: script output)
OBSERVATION: fogSignal(1999) printed fogSignal(1999) => 60s (source: script output)
OBSERVATION: fogSignal(2000) printed fogSignal(2000) => off (source: script output)
OBSERVATION: fogSignal(-1) threw Error: visibility? (source: script output)
OBSERVATION: fogSignal(1500.5) threw Error: visibility? (source: script output)
OBSERVATION: fogSignal("500") threw Error: visibility? (source: script output)

## logRef observations

OBSERVATION: logRef("lamp",2027,7) printed logRef("lamp",2027,7) => SKP-L2027-007 (source: script output)
OBSERVATION: logRef("visit",2099,999) printed logRef("visit",2099,999) => SKP-V2099-999 (source: script output)
OBSERVATION: logRef("oil",2000,1) printed logRef("oil",2000,1) => SKP-O2000-001 (source: script output)
OBSERVATION: logRef("fog",1999,5) threw Error: year? (source: script output)
OBSERVATION: logRef("fog",2027,0) threw Error: seq? (source: script output)
OBSERVATION: logRef("fog",2027,1000) threw Error: seq? (source: script output)
OBSERVATION: logRef("toString",2027,5) threw Error: kind? (source: script output)
OBSERVATION: logRef("Lamp",2027,5) threw Error: kind? (source: script output)

## Explanations

OBSERVATION: lightOn("Fl(12) 30s", 0) threw Error: pattern? because the pattern string does not match the required regular expression (source: script output)
INFERENCE: "Fl(12) 30s" is rejected at pattern validation because the regular expression allows only one digit inside the parentheses, so "12" fails before any groups check can run (source: lightOn observations)
OBSERVATION: logRef("toString",2027,5) threw Error: kind? because "toString" is not a key of the CODES object (source: script output)
INFERENCE: "toString" is refused as a log kind because the helper checks membership in the fixed CODES object rather than accepting arbitrary strings (source: logRef observations)

## Unknowns

UNKNOWN: whether the helper is used in any production system, because only the demonstration source was examined (source: helper source)
UNKNOWN: whether the helper exports any functions beyond lightOn, watchFor, oilDays, fogSignal and logRef, because the supplied source shows only these five exports (source: helper source)