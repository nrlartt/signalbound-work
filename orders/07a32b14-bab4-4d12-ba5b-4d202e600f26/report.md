# EIP-2930: Optional access lists

## Observations

OBSERVATION: EIP-2930 is titled "Optional access lists" and is Final Standards Track: Core. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: Authors are Vitalik Buterin (@vbuterin) and Martin Swende (@holiman). (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: Created date is 2020-08-29. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: Required EIPs are EIP-2718 and EIP-2929. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: The access list addresses contract breakage risks introduced by EIP-2929 by letting transactions pre-specify and pre-pay for accounts and storage slots they plan to access, so SLOAD and EXT* opcodes cost only 100 gas during execution. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: ACCESS_LIST_ADDRESS_COST is 2400 gas per address. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: ACCESS_LIST_STORAGE_KEY_COST is 1900 gas per storage key. (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: The introduced transaction type number is TransactionType 1, formatted as 0x01 || rlp([chainId, nonce, gasPrice, gasLimit, to, value, data, accessList, signatureYParity, signatureR, signatureS]). (source: https://eips.ethereum.org/EIPS/eip-2930)

OBSERVATION: The GitHub mirror shows the same metadata: title Optional access lists, authors Vitalik Buterin (@vbuterin) and Martin Swende (@holiman), status Final, type Standards Track, category Core, created 2020-08-29, requires 2718 and 2929. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md)

OBSERVATION: The GitHub mirror repeats the same Simple Summary, Abstract, Motivation, Parameters, and transaction format as the official EIP page. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md)

## Inferences

INFERENCE: Access lists exist to let transactions pre-declare state they will touch at a discounted gas price, reducing execution cost and mitigating breakage from EIP-2929's higher access costs. (source: OBSERVATION lines about problem, costs, and transaction type from https://eips.ethereum.org/EIPS/eip-2930)

INFERENCE: Both fetched sources agree on all core facts, so the report relies on consistent data across the official EIP site and the GitHub mirror. (source: OBSERVATION lines from https://eips.ethereum.org/EIPS/eip-2930 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md)

## Unread sources and limitations

UNKNOWN: No unread sources exist; both permitted sources were fetched successfully. (source: worker fetch result for source 1 and source 2)

## Sources

- https://eips.ethereum.org/EIPS/eip-2930
- https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2930.md