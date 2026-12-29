# Control flow findings

## findings
OBSERVATION: `cashOut` reads `owed[msg.sender]` into `amt` (line 43), requires `amt > 0` (line 44), performs an external call `payable(msg.sender).call{value: amt}("")` (line 45), requires `ok` (line 46), and then sets `owed[msg.sender] = 0` (line 47). (source: supplied Solidity source, PavilionGuidePool.sol lines 43-47)
OBSERVATION: The external call in `cashOut` occurs before `owed[msg.sender]` is cleared. (source: supplied Solidity source, PavilionGuidePool.sol lines 45-47)
INFERENCE: The observed ordering in `cashOut` means a recipient contract could receive control at line 45 while `owed[msg.sender]` still holds the prior value; this is a control-flow ordering observation only. (source: supplied Solidity source, PavilionGuidePool.sol lines 43-47)
OBSERVATION: `settleAll` iterates with `for (uint256 i = 0; i < guides.length; i++)` over the full `guides` array and performs state updates inside the loop (lines 34-38), then sets `totalShifts = 0` after the loop (line 39). (source: supplied Solidity source, PavilionGuidePool.sol lines 34-39)
OBSERVATION: `logShifts` appends a new guide with `guides.push(guide)` when `listed[guide]` is false (line 17), increasing `guides.length`. (source: supplied Solidity source, PavilionGuidePool.sol lines 16-20)
INFERENCE: Because `settleAll` iterates to `guides.length` and `logShifts` can grow that array, `settleAll` execution cost scales with the number of listed guides. (source: supplied Solidity source, PavilionGuidePool.sol lines 16-20, 34-39)
OBSERVATION: No external calls are present in `logShifts`, `setFee`, `tip`, or `settleAll`; only `cashOut` performs an external call. (source: supplied Solidity source, PavilionGuidePool.sol lines 16-48)

## limits
UNKNOWN: Whether reentrant entry into `cashOut` during the line 45 external call can produce an unintended state outcome is not established from source alone. (source: supplied Solidity source, PavilionGuidePool.sol lines 43-47; no reviewed runtime proof record)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether `guides.length` can grow large enough in practice to make `settleAll` fail due to gas limits was not checked. (source: supplied Solidity source, PavilionGuidePool.sol lines 17, 34-39; no deployment or runtime data)
UNKNOWN: External recipient behavior, contract ETH balance, and call context during execution were not checked. (source: supplied Solidity source only; no runtime environment or execution trace)
