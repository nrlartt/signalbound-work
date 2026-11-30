# EIP-3860: Limit and meter initcode

## Observations

OBSERVATION: EIP-3860 is titled "Limit and meter initcode" and is a Final Standards Track Core EIP. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: The authors are Martin Holst Swende (@holiman), Paweł Bylica (@chfast), Alex Beregszaszi (@axic), and Andrei Maiboroda (@gumb0). (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: The Created date is 2021-07-16. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: EIP-3860 requires EIP-170. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: MAX_INITCODE_SIZE equals 2 * MAX_CODE_SIZE, which equals 49152, where MAX_CODE_SIZE is defined by EIP-170 as 24576. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: INITCODE_WORD_COST is 2. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: initcode_cost(initcode) equals INITCODE_WORD_COST multiplied by ceil(len(initcode) / 32). (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: If the length of transaction data (initcode) in a create transaction exceeds MAX_INITCODE_SIZE, the transaction is invalid. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: For a create transaction, the transaction data cost formula is extended to include initcode_cost(initcode), included in transaction intrinsic cost, so a transaction with not enough gas to cover initcode cost is invalid. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: If the length of initcode to CREATE or CREATE2 instructions exceeds MAX_INITCODE_SIZE, instruction execution exceptionally aborts as if it runs out of gas. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: For CREATE and CREATE2 instructions, an extra gas cost equaling initcode_cost(initcode) is charged, deducted before calculation of the resulting contract address and execution of initcode. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: The stated reason for the extra per-word cost is to represent the cost of jumpdest-analysis, which scales linearly with initcode size and is currently not metered. (source: https://eips.ethereum.org/EIPS/eip-3860)

OBSERVATION: The EIP also states a nice-to-have property that EVM code size, code offset (PC), and jump offset fit a 16-bit value. (source: https://eips.ethereum.org/EIPS/eip-3860)

## Inferences

INFERENCE: A create transaction whose initcode is too large is rejected as invalid before execution, whereas a CREATE/CREATE2 instruction with oversized initcode causes exceptional abort during execution rather than invalidating the containing transaction outright. (source: https://eips.ethereum.org/EIPS/eip-3860)

INFERENCE: The per-byte cost of initcode metering is 0.0625 gas, derived from 2 gas per 32-byte word, though fractional gas costs are not permitted in the EVM. (source: https://eips.ethereum.org/EIPS/eip-3860)

## Unread sources and limitations

UNKNOWN: Source 2 was not read (HTTP 503); any facts it might have contained remain unknown. (source: worker fetch result for source 2)

UNKNOWN: The brief's requested fact about the stated reason for the extra per-word cost is present in source 1, so no additional fact from source 2 is needed for that item; however, any other facts unique to source 2 could not be established because it was not read. (source: worker fetch result for source 2)

## Sources

https://eips.ethereum.org/EIPS/eip-3860