# EIP-6780: SELFDESTRUCT only in same transaction

## Observations
OBSERVATION: EIP-6780 is titled "SELFDESTRUCT only in same transaction" and its status is Final Standards Track: Core. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The Created date is 2023-03-25. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The authors are Guillaume Ballet (@gballet), Vitalik Buterin (@vbuterin), and Dankrad Feist (@dankrad). (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The EIP requires EIP-2681, EIP-2929, and EIP-3529. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: When SELFDESTRUCT runs in a transaction that is not the same as the contract's creation, the current execution frame halts, no data is deleted (including storage keys, code, or the account itself), and the entire account balance transfers to the target. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: If the target is the same as the calling contract in a later transaction, there is no net change in balances and Ether is not burnt, unlike the prior specification. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: No refund is given since EIP-3529, and the rules of EIP-2929 regarding SELFDESTRUCT remain unchanged. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: When SELFDESTRUCT runs in the same transaction as the contract was created, it continues to behave as before: the current execution frame halts, data is deleted as previously specified, the entire account balance transfers to the target, and the calling contract's balance is set to 0. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: If the target is the same as the calling contract in the same transaction as creation, Ether is burnt. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: A contract is considered created at the beginning of a create transaction or when a CREATE series operation begins execution (CREATE, CREATE2, and future contract-deploying operations); if a balance exists at the contract's new address it is still considered a contract creation. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The stated motivation is that SELFDESTRUCT requires large state changes, particularly removing all code and storage, which will not be possible in the future with Verkle trees because each account will be stored in many different account keys not obviously connected to the root account. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The SELFDESTRUCT opcode remains deprecated as specified in EIP-6049; any use in newly deployed contracts is strongly discouraged, and future EVM changes might further reduce its functionality. (source: https://eips.ethereum.org/EIPS/eip-6780)
OBSERVATION: The GitHub page confirms the same title, authors, created date 2023-03-25, status Final, type Standards Track, category Core, and requires 2681, 2929, 3529. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-6780.md)

## Inferences
INFERENCE: The practical effect of EIP-6780 is that SELFDESTRUCT no longer deletes a contract except when used in the same transaction that created it; in all later transactions it only transfers the balance and halts the frame. (source: https://eips.ethereum.org/EIPS/eip-6780)
INFERENCE: Because the same specification text appears on both the eips.ethereum.org page and the GitHub page, the two sources agree on every reported fact. (source: https://eips.ethereum.org/EIPS/eip-6780 and https://github.com/ethereum/EIPs/blob/master/EIPS/eip-6780.md)

## Unread sources and limitations
UNKNOWN: No unread sources exist; both briefed sources were successfully fetched and read. (source: worker fetch result for source 1 and source 2)

## Sources
https://eips.ethereum.org/EIPS/eip-6780
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-6780.md

Word count: 297