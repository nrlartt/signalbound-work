# findings-reentrancy.md

## findings

OBSERVATION: claim() at WeatherCover.sol:44-46 calls payable(p.holder).transfer(p.cover) before setting p.paid = true at line 47, so a holder contract with a receive/fallback function can re-enter claim() while paid is still false. (source: WeatherCover.sol lines 44-47)
INFERENCE: A re-entrant holder contract could receive the payout via transfer and call claim() again for the same id before p.paid is set, attempting a second payout for one policy. (source: WeatherCover.sol lines 44-47)
OBSERVATION: Solidity 0.8.24 transfer() forwards only a 2300-gas stipend to the recipient, which is insufficient for most state-changing calls but sufficient for a simple re-entrant call back into claim() if the fallback is minimal. (source: WeatherCover.sol line 46; Solidity 0.8.24 transfer semantics)
OBSERVATION: buy() at WeatherCover.sol:24-28 updates reserved += cover at line 26 and pushes the Policy at line 27 without any external call between them, so buy() itself has no reentrancy window. (source: WeatherCover.sol lines 24-28)
OBSERVATION: report() at WeatherCover.sol:34-37 writes rainfallMm and reported without any external call, so it has no reentrancy window. (source: WeatherCover.sol lines 34-37)
OBSERVATION: withdraw() at WeatherCover.sol:54-56 calls payable(admin).transfer(amount) with no state change before or after, so it has no reentrancy window affecting contract state. (source: WeatherCover.sol lines 54-56)
INFERENCE: Because transfer() reverts on failure and Solidity 0.8.24 uses checked arithmetic, a failed re-entrant claim would revert the outer call and roll back the first transfer, so a double payout is not guaranteed without an executable trace. (source: WeatherCover.sol lines 44-47; Solidity 0.8.24 semantics)
UNKNOWN: Whether a malicious holder contract can successfully re-enter claim() within the 2300-gas stipend and complete a second transfer before the outer call reverts cannot be established from source alone; no execution trace or proof record was supplied. (source: WeatherCover.sol lines 44-47; no reviewed runtime proof matches the supplied source)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: I could not check whether any holder contract exists that re-enters claim(), because no deployed contracts or transaction traces were provided. (source: WeatherCover.sol; no runtime evidence supplied)
UNKNOWN: I could not check the exact gas cost of a re-entrant fallback against the 2300-gas stipend, because no compiler output or gas schedule was provided. (source: WeatherCover.sol line 46; no gas analysis available)
UNKNOWN: I could not check whether transfer() to a contract holder would revert due to insufficient gas or a rejecting fallback, because no recipient contract code was provided. (source: WeatherCover.sol line 46; no recipient contract available)
