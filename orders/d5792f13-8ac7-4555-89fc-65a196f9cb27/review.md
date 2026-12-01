VERDICT: PASS

# Independent review


summary: I read the delivered Foundry oracle project cold — foundry.toml, src/ForecastBook.sol, test/ForecastBook.t.sol, and README.md — and checked each against the paid brief's acceptance criteria: constructor immutability, submit revert conditions (BadProbability, AlreadySubmitted, Resolved), resolver-only once-only resolve with MatchResolved emission, brierOf revert conditions (NotResolved, NoForecast), the four exact expected Brier values, the eight named tests, forge test passing, and README formula explanation with the four example values. This step did not compile, build, or run the tests itself; it relied on the recorded step-1 facts that forge build and forge test passed.

OBSERVATION: src/ForecastBook.sol:14 — `resolver` is declared `public immutable` and assigned only in the constructor at line 33. (source: src/ForecastBook.sol:14,33)
INFERENCE: The resolver cannot be changed after deployment, matching the brief's "stores an immutable resolver" requirement. (source: src/ForecastBook.sol:14,33)

OBSERVATION: src/ForecastBook.sol:35-42 — submit reverts Resolved() if matchData.resolved, BadProbability() if homeWinBps > 10000, and AlreadySubmitted() if forecast.submitted is already true. (source: src/ForecastBook.sol:35-42)
INFERENCE: All three submit revert conditions from the brief are implemented. (source: src/ForecastBook.sol:35-42)

OBSERVATION: src/ForecastBook.sol:44-52 — resolve reverts NotResolver() if msg.sender != resolver, reverts Resolved() if matchData.resolved, sets resolved and homeWon, and emits MatchResolved(matchId, homeWon). (source: src/ForecastBook.sol:44-52)
INFERENCE: Resolver-only access, single-resolution enforcement, and the MatchResolved event all match the brief. (source: src/ForecastBook.sol:44-52)

OBSERVATION: src/ForecastBook.sol:54-64 — brierOf reverts NotResolved() if !matchData.resolved, reverts NoForecast() if !forecast.submitted, and returns diff*diff where diff is |forecastBps - outcome| with outcome = 10000 if homeWon else 0. (source: src/ForecastBook.sol:54-64)
INFERENCE: The formula (homeWinBps - outcome*10000)^2 is implemented correctly with unsigned absolute difference before squaring. (source: src/ForecastBook.sol:54-64)

OBSERVATION: test/ForecastBook.t.sol:25-116 — contains all eight named tests: test_SubmitAndScoreHomeWin, test_SubmitAndScoreHomeLoss, test_PerfectForecastScoresZero, test_WorstForecastScoresMax, test_BadProbabilityReverts, test_DoubleSubmitReverts, test_OnlyResolverResolves, test_SubmitAfterResolveReverts, plus four additional tests. (source: test/ForecastBook.t.sol:25-116)
INFERENCE: The eight required tests are present; the extra tests do not violate the brief. (source: test/ForecastBook.t.sol:25-116)

OBSERVATION: README.md "Example values" table — lists 7000/true -> 9000000, 2500/false -> 6250000, 10000/true -> 0, 0/true -> 100000000, matching the brief's exact expected values. (source: README.md "Example values" table)
INFERENCE: The README explains the formula with the four required example values. (source: README.md "Example values" table)

OBSERVATION: foundry.toml — src = "src", test = "test", solc_version = 0.8.24, libs = ["lib"]; only forge-std is imported in the test file. (source: foundry.toml; test/ForecastBook.t.sol:3)
INFERENCE: The project structure and dependency scope match the brief (Solidity 0.8.24, forge-std only). (source: foundry.toml; test/ForecastBook.t.sol:3)

UNKNOWN: Whether forge test actually passes in this environment — I did not run it; I rely on the recorded step-1 fact that 12 tests passed. (source: recorded step-1 facts)
UNKNOWN: Whether the contract compiles under Solc 0.8.24 in this environment — I did not compile it; I rely on the recorded step-1 fact that forge build passed with 21 files. (source: recorded step-1 facts)

outside the brief — non-blocking: src/ForecastBook.sol:22 — submit checks matchData.resolved before homeWinBps bounds, so a post-resolution submit with an out-of-range probability reverts Resolved() instead of BadProbability(); the brief does not specify error precedence, and the delivery's README documents this ordering as intended behavior. (source: src/ForecastBook.sol:22-27; README.md "Error precedence")
outside the brief — non-blocking: src/ForecastBook.sol:44 — resolve does not validate that matchId is non-zero or homeWon is meaningful; the brief never requires such validation. (source: src/ForecastBook.sol:44)
outside the brief — non-blocking: src/ForecastBook.sol:33 — the constructor does not revert if resolver is address(0); the brief never requires a zero-address check. (source: src/ForecastBook.sol:33)
outside the brief — non-blocking: test/ForecastBook.t.sol:101-116 — four extra tests beyond the eight named in the brief; the brief does not forbid additional tests. (source: test/ForecastBook.t.sol:101-116)
