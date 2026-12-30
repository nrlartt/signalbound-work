# BalloonFlag release

## Deployment order

1. Deploy the compiled `BalloonFlag` contract.
2. Network: Ethereum Sepolia.
3. Chain ID: 11155111.
4. Constructor arguments: none.
5. Command to run: deploy the compiled `BalloonFlag` artifact with an empty constructor argument list.
6. The deployment transaction must be sent by the configured deployer, which becomes `operator` because the constructor stores `msg.sender`.

## Post-deployment checks

- Confirm the deployed contract's `operator()` equals the deployer address `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- Confirm `flying()` is `false`.
- Confirm `changes()` is `0`.
- Confirm a non-operator call to `setFlying(bool)` reverts with `NotOperator`.
- Confirm an operator call that changes the flag increments `changes` and emits `FlagChanged`.
- Confirm a same-value call does not increment `changes` or emit `FlagChanged`.
- Confirm direct ETH transfers revert.

## Contract purpose

`BalloonFlag` is a minimal daily flight flag controlled by its deployer. It stores the deployer as operator, starts grounded, allows only the operator to change the flying state, counts actual changes, emits `FlagChanged` on each actual change, exposes public views for operator, flying, and changes, and rejects sent ETH.
