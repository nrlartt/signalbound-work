## summary
Reviewed WoolDyeLottery.sol from the permissions/access-control angle and documented caller-restriction observations for each state-changing path, ranked by permission risk, in findings-permissions.md. This step did not review math, randomness/economics, control-flow/reentrancy safety beyond permission relevance, provide runtime proofs, or produce the merged audit.md.

## files
- path: findings-permissions.md
  content: |
    # Permissions findings

    ## findings

    OBSERVATION: `changePrice(uint256 p)` is `external` and assigns `ticketPrice = p` with no `msg.sender` check or role restriction. (source: WoolDyeLottery.sol lines 27-29)
    INFERENCE: The contract source does not enforce any caller boundary on price changes, so the permission to modify `ticketPrice` is not restricted by on-chain access control. (source: WoolDyeLottery.sol lines 27-29; WoolDyeLottery.sol lines 15-17 show `dyer` is the only stored role)

    OBSERVATION: `draw()` is `external` and has no `msg.sender` check; its guards are `!drawn && block.timestamp >= drawAt` and `tickets.length > 0`. (source: WoolDyeLottery.sol lines 31-33)
    INFERENCE: The contract source does not restrict who may trigger the draw once time and state conditions are met, so draw execution permission is open to any caller under those conditions. (source: WoolDyeLottery.sol lines 31-42)

    OBSERVATION: `collectFee()` requires `require(msg.sender == dyer && drawn, "dyer")` before transferring the remaining `pot` to `payable(dyer)`. (source: WoolDyeLottery.sol lines 43-49)
    OBSERVATION: `cancelRound()` requires `require(msg.sender == dyer && !drawn, "dyer")` before setting `drawn = true` and recording refunds for ticket holders. (source: WoolDyeLottery.sol lines 51-57)

    OBSERVATION: `enter()` is `external` and payable with no caller-role restriction; it only checks time and exact price before recording a ticket and increasing `pot`. (source: WoolDyeLottery.sol lines 20-25)
    OBSERVATION: `claimRefund()` is `external` with no caller-role restriction; it reads `refunds[msg.sender]`, clears that caller's entry, and sends the amount to `msg.sender`. (source: WoolDyeLottery.sol lines 59-64)

    OBSERVATION: `dyer` is set only in the constructor as `msg.sender` and there is no function that updates `dyer`. (source: WoolDyeLottery.sol lines 15-18)
    INFERENCE: Administrative authority visible in source is fixed to the deployer address because only `collectFee` and `cancelRound` check `dyer` and no ownership/role transfer path exists. (source: WoolDyeLottery.sol lines 15-18; WoolDyeLottery.sol lines 43-44; WoolDyeLottery.sol lines 51-52)

    ## limits

    UNKNOWN: Whether unrestricted `changePrice()` or permissionless `draw()` is intended by the project's off-chain operational model could not be established. (source: supplied Solidity source only; no specification, tests, or deployment/role documentation provided)
    UNKNOWN: Whether `dyer` is expected to be an EOA, multisig, or governed contract, and whether that key-management choice is acceptable, could not be established. (source: supplied Solidity source only; no deployment or governance context provided)
    UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
