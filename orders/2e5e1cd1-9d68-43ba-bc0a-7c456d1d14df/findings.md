# Findings

## FeedGrams results
OBSERVATION: feedGrams(1,1) printed "feedGrams(1,1) => 0.1" (source: helper script output)
OBSERVATION: feedGrams(10,4) printed "feedGrams(10,4) => 1.2" (source: helper script output)
OBSERVATION: feedGrams(7,3) printed "feedGrams(7,3) => 0.7" (source: helper script output)
OBSERVATION: feedGrams(500,60) printed "feedGrams(500,60) => 900" (source: helper script output)
OBSERVATION: feedGrams(3,7) printed "feedGrams(3,7) => 0.7" (source: helper script output)
OBSERVATION: feedGrams(0,5) threw "count?" (source: helper script output)
OBSERVATION: feedGrams(5,61) threw "size?" (source: helper script output)
OBSERVATION: feedGrams(2.5,5) threw "count?" (source: helper script output)

## TankLitres results
OBSERVATION: tankLitres(100,50,40) printed "tankLitres(100,50,40) => 180" (source: helper script output)
OBSERVATION: tankLitres(10,10,10) printed "tankLitres(10,10,10) => 0" (source: helper script output)
OBSERVATION: tankLitres(33,21,17) printed "tankLitres(33,21,17) => 11" (source: helper script output)
OBSERVATION: tankLitres(400,400,400) printed "tankLitres(400,400,400) => 5760" (source: helper script output)
OBSERVATION: tankLitres(9,50,50) threw "cm?" (source: helper script output)
OBSERVATION: tankLitres(100,50,"40") threw "cm?" (source: helper script output)

## Ticket results
OBSERVATION: ticket(3,false) printed "ticket(3,false) => 0" (source: helper script output)
OBSERVATION: ticket(4,false) printed "ticket(4,false) => 650" (source: helper script output)
OBSERVATION: ticket(15,false) printed "ticket(15,false) => 650" (source: helper script output)
OBSERVATION: ticket(16,false) printed "ticket(16,false) => 1100" (source: helper script output)
OBSERVATION: ticket(64,true) printed "ticket(64,true) => 550" (source: helper script output)
OBSERVATION: ticket(65,false) printed "ticket(65,false) => 700" (source: helper script output)
OBSERVATION: ticket(15,true) printed "ticket(15,true) => 325" (source: helper script output)
OBSERVATION: ticket(121,false) threw "age?" (source: helper script output)
OBSERVATION: ticket(30,"yes") threw "member?" (source: helper script output)
OBSERVATION: ticket(30,1) threw "member?" (source: helper script output)

## FeedingAt results
OBSERVATION: feedingAt(540) printed "feedingAt(540) => Sharks" (source: helper script output)
OBSERVATION: feedingAt(600) printed "feedingAt(600) => Sharks" (source: helper script output)
OBSERVATION: feedingAt(619) printed "feedingAt(619) => Sharks" (source: helper script output)
OBSERVATION: feedingAt(620) printed "feedingAt(620) => none" (source: helper script output)
OBSERVATION: feedingAt(735) printed "feedingAt(735) => Rays" (source: helper script output)
OBSERVATION: feedingAt(900) printed "feedingAt(900) => Otters" (source: helper script output)
OBSERVATION: feedingAt(1080) printed "feedingAt(1080) => none" (source: helper script output)
OBSERVATION: feedingAt(539) threw "minute?" (source: helper script output)
OBSERVATION: feedingAt(600.5) threw "minute?" (source: helper script output)

## TankCode results
OBSERVATION: tankCode("reef",3) printed "tankCode(\"reef\",3) => RF-03" (source: helper script output)
OBSERVATION: tankCode("deep",99) printed "tankCode(\"deep\",99) => DP-99" (source: helper script output)
OBSERVATION: tankCode("kelp",10) printed "tankCode(\"kelp\",10) => KP-10" (source: helper script output)
OBSERVATION: tankCode("Reef",3) threw "zone?" (source: helper script output)
OBSERVATION: tankCode("constructor",3) threw "zone?" (source: helper script output)
OBSERVATION: tankCode("river",0) threw "n?" (source: helper script output)
OBSERVATION: tankCode("river",100) threw "n?" (source: helper script output)

## Explanations
INFERENCE: tankLitres(10,10,10) is 0 because 10*10*10*9/10000 equals 0.9 and Math.floor rounds it down to 0 (source: tankLitres(10,10,10) observation and the helper's tankLitres formula)
INFERENCE: feedGrams(7,3) and feedGrams(3,7) agree because multiplication is commutative, so count*sizeCm is 21 in both calls and the same ceiling and division produce 0.7 (source: feedGrams(7,3) and feedGrams(3,7) observations)
INFERENCE: ticket(30,1) throws because member must be a boolean and 1 is a number, so the member check fails before any price is computed (source: ticket(30,1) observation and the helper's ticket member check)

## Unknowns
UNKNOWN: whether the helper was executed under Node 22 or later, because the brief required that environment but no version output was captured (source: requirement to run under Node 22+ versus absence of a node --version observation)
UNKNOWN: whether networking was disabled during execution, because the brief required it but no network-state observation was captured (source: requirement to disable networking versus absence of a network-state observation)
