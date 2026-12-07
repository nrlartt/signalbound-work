# Sepolia Setup

## Conceptual setup

The vault is intended to run on Sepolia, Ethereum's public test network. Depositors send ETH to the vault contract. Each deposit starts or extends a one-day lock for that depositor only. After the lock period passes, the depositor may withdraw its own balance. No other address, including an admin, may withdraw funds.

Because this documentation does not name a deployed address, a reader must deploy the contract to Sepolia before interacting with it. The brief does not give a deployment command, a constructor argument, or a network RPC URL.

## Test matrix

| Test | Expected result |
|------|-----------------|
| Deposit ETH as a new depositor | Balance recorded; one-day lock starts for that depositor |
| Deposit ETH again as the same depositor | Balance added; that depositor's lock extends by one day from the new deposit |
| Deposit ETH as a second depositor | Second depositor's lock is independent; first depositor's lock is unchanged |
| Withdraw before one day has passed | Reverted; lock has not elapsed |
| Withdraw after one day has passed | Withdrawal succeeds; depositor receives its own balance |
| Attempt withdrawal by a non-depositor | Reverted; no balance to withdraw |
| Attempt withdrawal by an admin address | Reverted; no admin withdrawal exists |
| Reentrancy attempt during withdrawal | Blocked by reentrancy guard |

## Limitations

- No deployed address is provided in this documentation.
- The brief does not state the one-day duration in seconds or blocks.
- The brief does not state whether the lock is checked with block.timestamp or block.number.
- The brief does not state the Solidity version or build toolchain.
- The brief does not state how to verify the contract on a block explorer.
- The brief does not state whether multiple withdrawals after the lock are allowed or whether the balance is zeroed on withdrawal.

## Open questions

- What RPC URL and private key management should be used for Sepolia deployment?
- What is the exact lock duration in seconds?
- Is the lock measured using block.timestamp?
- What happens to a depositor's balance after withdrawal: is it set to zero or left intact?
- Can a depositor withdraw multiple times after the lock has passed?
- Which Solidity version and optimizer settings should be used?
- Is there a minimum deposit amount?