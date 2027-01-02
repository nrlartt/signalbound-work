# Sourced Technical Comparison: EIP-4337 vs EIP-7702

## Observations

OBSERVATION: EIP-4337 is described as account abstraction without consensus-layer protocol changes, relying on higher-layer infrastructure and a separate mempool of UserOperation objects. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-4337 states that bundlers package UserOperation objects into a transaction making a handleOps call to a special contract. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-4337 states that accounts are expected to have a validateUserOp method that verifies the signature and pays the fee, and execution happens only if this method returns successfully. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-4337 states an expected workflow is for an account to have an execute function that parses remaining calldata as a series of one or more calls. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-4337 motivation includes atomic multi-operations, paying transaction fees with ERC-20 tokens, developers paying fees for users, and sponsored transaction use cases. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-4337 rationale states the main challenge is DoS safety and describes a separation between validation and execution to prevent fee-payment and mempool-clogging attacks. (source: https://eips.ethereum.org/EIPS/eip-4337)
OBSERVATION: EIP-7702 adds a new EIP-2718 transaction type that allows EOAs to set code in their account. (source: https://eips.ethereum.org/EIPS/eip-7702)
OBSERVATION: EIP-7702 states authorization tuples are formatted as [chain_id, address, nonce, y_parity, r, s], and a delegation indicator (0xef0100 || address) is written to the authorizing account's code. (source: https://eips.ethereum.org/EIPS/eip-7702)
OBSERVATION: EIP-7702 states the authorization list is processed before the execution portion of the transaction begins, but after the sender's nonce is incremented. (source: https://eips.ethereum.org/EIPS/eip-7702)
OBSERVATION: EIP-7702 motivation lists batching, sponsorship, and privilege de-escalation as target features. (source: https://eips.ethereum.org/EIPS/eip-7702)
OBSERVATION: EIP-7702 security considerations list implementation of secure delegate contracts, front running initialization, storage management, setting code as tx.origin, sponsored transaction relayers, and transaction propagation. (source: https://eips.ethereum.org/EIPS/eip-7702)
OBSERVATION: EIP-7702 states EOAs can masquerade as contracts to be included in ERC-4337 bundles in a way compatible with the existing EntryPoint. (source: https://eips.ethereum.org/EIPS/eip-7702)

## Inferences

INFERENCE: For 1) core protocol vs off-protocol architecture, EIP-4337 is off-protocol/higher-layer infrastructure, while EIP-7702 is a core protocol change via a new transaction type. (source: OBSERVATION: EIP-4337 avoids consensus-layer protocol changes and uses higher-layer infrastructure; OBSERVATION: EIP-7702 adds a new EIP-2718 transaction type)
INFERENCE: For 2) transaction sponsorship and batching capabilities, both support sponsorship and batching, but EIP-4337 implements them through UserOperations, bundlers, paymasters, and account execute logic, while EIP-7702 enables them by letting EOAs set delegated code through a native transaction. (source: OBSERVATION: EIP-4337 motivation; OBSERVATION: EIP-4337 execute function workflow; OBSERVATION: EIP-7702 motivation; OBSERVATION: EIP-7702 set-code transaction and delegation indicator)
INFERENCE: For 3) delegation lifecycle and revocation model, EIP-7702 delegation is established when an authorization tuple is processed and a delegation indicator is written to the EOA's code before execution. (source: OBSERVATION: EIP-7702 authorization tuples and delegation indicator; OBSERVATION: EIP-7702 authorization list processed before execution)
INFERENCE: For 4) key security considerations, EIP-4337's key documented concern in the fetched text is DoS safety addressed by separating validation from execution and requiring successful validateUserOp before execution, while EIP-7702's fetched text highlights delegate-contract security, initialization front-running, storage management, tx.origin behavior, sponsored relayers, and transaction propagation. (source: OBSERVATION: EIP-4337 DoS safety rationale and validateUserOp; OBSERVATION: EIP-7702 security considerations)

| Dimension | EIP-4337 | EIP-7702 |
|---|---|---|
| 1) Core protocol vs off-protocol architecture | Off-protocol: no consensus-layer changes; UserOperation alt mempool; bundlers call EntryPoint handleOps. (source: https://eips.ethereum.org/EIPS/eip-4337) | Core protocol: new EIP-2718 set-code transaction type allowing EOAs to set code. (source: https://eips.ethereum.org/EIPS/eip-7702) |
| 2) Transaction sponsorship and batching capabilities | Supports ERC-20 fee payment, sponsored use cases, and batched execution via account execute/calls; bundlers package UserOperations. (source: https://eips.ethereum.org/EIPS/eip-4337) | Motivated by batching and sponsorship; delegated EOA code enables these UX features via native transaction. (source: https://eips.ethereum.org/EIPS/eip-7702) |
| 3) Delegation lifecycle and revocation model | Uses smart contract account validation/execution model; EIP-7702 delegated smart contract accounts are listed as supported/related. (source: https://eips.ethereum.org/EIPS/eip-4337) | Delegation set by authorization tuple writing delegation indicator (0xef0100 || address) to EOA code; authorization processed before execution and after sender nonce increment. (source: https://eips.ethereum.org/EIPS/eip-7702) |
| 4) Key security considerations | DoS safety: separate validation from execution; validateUserOp must succeed before execution. (source: https://eips.ethereum.org/EIPS/eip-4337) | Secure delegate contracts, front-running initialization, storage management, setting code as tx.origin, sponsored transaction relayers, transaction propagation. (source: https://eips.ethereum.org/EIPS/eip-7702) |

## Unread sources and limitations

UNKNOWN: The full revocation or clearing mechanism for an EIP-7702 delegation indicator is not established from the fetched excerpt. (source: https://eips.ethereum.org/EIPS/eip-7702)
UNKNOWN: Detailed paymaster contract behavior and the full EIP-4337 security-considerations section are not established from the fetched excerpt. (source: https://eips.ethereum.org/EIPS/eip-4337)
UNKNOWN: Detailed mitigations for EIP-7702 security-consideration items beyond the listed headings are not established from the fetched excerpt. (source: https://eips.ethereum.org/EIPS/eip-7702)

## Sources

- https://eips.ethereum.org/EIPS/eip-4337
- https://eips.ethereum.org/EIPS/eip-7702
