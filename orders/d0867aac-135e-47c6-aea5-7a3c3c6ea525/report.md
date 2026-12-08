# EIP-2200: Structured Definitions for Net Gas Metering

## Observations
OBSERVATION: EIP-2200 is titled "Structured Definitions for Net Gas Metering," is Final Standards Track Core, authored by Wei Tang (@sorpaas), created 2019-07-18, and links discussions-to sorpaas#1. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2200.md)
OBSERVATION: EIP-2200 implements net gas metering and is a combined version of EIP-1283 and EIP-1706, structured for interoperability with other gas changes such as EIP-1884. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: The EIP provides a structured definition of net gas metering changes for the SSTORE opcode, enabling new usages for contract storage and reducing excessive gas costs where they do not match how most implementations work. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: SLOAD_GAS changed from 200 to 800; SSTORE_SET_GAS is 20000 and not changed; SSTORE_RESET_GAS is 5000 and not changed; SSTORE_CLEARS_SCHEDULE is 15000 and not changed. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: If gasleft is less than or equal to the gas stipend, the current call frame fails with an out-of-gas exception. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: The original EIP-1283 definition created a danger of a new kind of reentrancy attack because Solidity by default grants a stipend of 2300 gas to simple transfer calls; the danger is mitigated if SSTORE is not allowed in a low gasleft state, without breaking backward compatibility or the original intention of EIP-1283. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: If current value equals new value (a no-op), SLOAD_GAS is deducted. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: If original value does not equal current value (the slot is dirty), SLOAD_GAS is deducted, then both clauses apply: if original value is not 0 and current value is 0, remove SSTORE_CLEARS_SCHEDULE from the refund counter; if new value is 0, add SSTORE_CLEARS_SCHEDULE to the refund counter; if original value equals new value (the slot is reset), add SSTORE_SET_GAS - SLOAD_GAS to the refund counter when original value is 0, otherwise add SSTORE_RESET_GAS - SLOAD_GAS. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: The EIP mostly achieves what transient storage tries to do (EIP-1087 and EIP-1153) without introducing dirty maps or an extra storage struct, and it does not suffer from EIP-1087's optimization limitation because EIP-1087 requires keeping a dirty map for storage changes. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: With call-frame refund counter, the counter can go negative; with transaction-wise refund counter, the counter always stays positive. (source: https://eips.ethereum.org/EIPS/eip-2200)
OBSERVATION: The GitHub page excerpt ends mid-sentence at "the counter a" and does not show the remainder of the specification, rationale, backwards compatibility, test cases, implementation, appendix, or alternatives sections. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2200.md)

## Inferences
INFERENCE: The 2300-gas stipend check was added to prevent the reentrancy attack vector introduced by EIP-1283 while preserving backward compatibility. (source: OBSERVATION lines about the 2300-gas stipend and low gasleft mitigation)
INFERENCE: Because SLOAD_GAS is 800, a no-op SSTORE costs 800 gas and a dirty-slot SSTORE deducts 800 gas before applying the reset/refund clauses. (source: OBSERVATION lines about SLOAD_GAS value and no-op/dirty logic)
INFERENCE: Resetting a dirty slot to its original non-zero value refunds SSTORE_RESET_GAS - SLOAD_GAS, i.e. 4200 gas; resetting to original value 0 refunds SSTORE_SET_GAS - SLOAD_GAS, i.e. 19200 gas. (source: OBSERVATION lines about gas values and reset refund clauses)

## Unread sources and limitations
UNKNOWN: The alternatives the page considered are not in sources; the fetched excerpts contain no alternatives section, and the GitHub excerpt is truncated before any such section could appear. (source: https://eips.ethereum.org/EIPS/eip-2200 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2200.md)
UNKNOWN: Source 2 was read successfully but its excerpt is truncated, so any facts beyond the visible text cannot be established from it. (source: worker fetch result for source 2)

## Sources
https://eips.ethereum.org/EIPS/eip-2200
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2200.md
Word count: 337