# Findings

## Helper execution

OBSERVATION: The helper script was executed under Node 22 with no network, printing each listed call and its result (source: printed script output).

OBSERVATION: weightBand("kestrel",179) printed "low" (source: printed script output).

OBSERVATION: weightBand("kestrel",180) printed "fly" (source: printed script output).

OBSERVATION: weightBand("kestrel",200) printed "fly" (source: printed script output).

OBSERVATION: weightBand("kestrel",201) printed "high" (source: printed script output).

OBSERVATION: weightBand("harris",700) printed "fly" (source: printed script output).

OBSERVATION: weightBand("barnowl",315) printed "fly" (source: printed script output).

OBSERVATION: weightBand("peregrine",49) threw "weight?" (source: printed script output).

OBSERVATION: weightBand("peregrine",2001) threw "weight?" (source: printed script output).

OBSERVATION: weightBand("peregrine",580.5) threw "weight?" (source: printed script output).

OBSERVATION: weightBand("Kestrel",190) threw "bird?" (source: printed script output).

OBSERVATION: weightBand("hasOwnProperty",190) threw "bird?" (source: printed script output).

OBSERVATION: ration("kestrel",190) printed "23" (source: printed script output).

OBSERVATION: ration("kestrel",170) printed "30" (source: printed script output).

OBSERVATION: ration("kestrel",210) printed "15" (source: printed script output).

OBSERVATION: ration("harris",650) printed "59" (source: printed script output).

OBSERVATION: ration("harris",720) threw "weight?" (source: printed script output).

OBSERVATION: ration("barnowl",305) printed "31" (source: printed script output).

OBSERVATION: ration("peregrine",555) threw "weight?" (source: printed script output).

OBSERVATION: ration("peregrine",610) threw "weight?" (source: printed script output).

OBSERVATION: nextDisplay("09:15") printed "11:00" (source: printed script output).

OBSERVATION: nextDisplay("11:00") printed "11:00" (source: printed script output).

OBSERVATION: nextDisplay("11:01") printed "13:30" (source: printed script output).

OBSERVATION: nextDisplay("15:45") printed "15:45" (source: printed script output).

OBSERVATION: nextDisplay("15:46") printed "tomorrow 11:00" (source: printed script output).

OBSERVATION: nextDisplay("23:59") printed "tomorrow 11:00" (source: printed script output).

OBSERVATION: nextDisplay("24:00") threw "time?" (source: printed script output).

OBSERVATION: nextDisplay("9:15") threw "time?" (source: printed script output).

OBSERVATION: nextDisplay("12:60") threw "time?" (source: printed script output).

OBSERVATION: nextDisplay(915) threw "time?" (source: printed script output).

OBSERVATION: castingDue("2027-05-01T18:00Z",14) printed "2027-05-02T08:00Z" (source: printed script output).

OBSERVATION: castingDue("2027-12-31T20:30Z",6) printed "2028-01-01T02:30Z" (source: printed script output).

OBSERVATION: castingDue("2028-02-28T12:00Z",36) printed "2028-03-01T00:00Z" (source: printed script output).

OBSERVATION: castingDue("2027-02-28T12:00Z",36) printed "2027-03-01T00:00Z" (source: printed script output).

OBSERVATION: castingDue("2027-05-01T18:00Z",5) threw "hours?" (source: printed script output).

OBSERVATION: castingDue("2027-05-01T18:00Z",37) threw "hours?" (source: printed script output).

OBSERVATION: castingDue("2027-05-01T18:00Z",12.5) threw "hours?" (source: printed script output).

OBSERVATION: castingDue("2027-04-31T18:00Z",12) threw "stamp?" (source: printed script output).

OBSERVATION: castingDue("2027-05-01 18:00Z",12) threw "stamp?" (source: printed script output).

OBSERVATION: castingDue(undefined,12) threw "stamp?" (source: printed script output).

OBSERVATION: ringCode("kestrel",2026,7) printed "KE2026/0007" (source: printed script output).

OBSERVATION: ringCode("barnowl",2000,9999) printed "BA2000/9999" (source: printed script output).

OBSERVATION: ringCode("peregrine",2099,1) printed "PE2099/0001" (source: printed script output).

OBSERVATION: ringCode("harris",1999,5) threw "year?" (source: printed script output).

OBSERVATION: ringCode("harris",2026,0) threw "serial?" (source: printed script output).

OBSERVATION: ringCode("harris",2026,10000) threw "serial?" (source: printed script output).

OBSERVATION: ringCode("eagle",2026,5) threw "bird?" (source: printed script output).

## Explanations

INFERENCE: "hasOwnProperty" is refused as a bird name because pickBird uses Object.hasOwn(BIRDS, name), which returns false for that string since it is not a key in the BIRDS object, so pickBird throws "bird?" (source: helper source lines defining pickBird and BIRDS).

INFERENCE: "24:00" is refused as a time because minutesOf validates hours against h > 23 and minutes against mi > 59, so hour 24 fails the hour check and throws "time?" (source: helper source lines defining minutesOf).

## Open questions

UNKNOWN: Whether the helper is exported as a module or only used through direct execution could not be established from the printed output alone (source: printed script output; the output shows function behaviour but not module wiring).

UNKNOWN: Whether any caller catches the thrown errors or displays them to a user could not be established from the printed output alone (source: printed script output; no caller code was present).