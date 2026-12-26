# Access Control & Custody Findings

## findings

OBSERVATION: `inspector` is assigned once in the constructor to `msg.sender` and no function changes it afterward. (source: PneumaticVaultBond.sol lines 11-13)
INFERENCE: Authority is fixed at deployment, so there is no on-chain mechanism to rotate or recover from a compromised inspector. (source: PneumaticVaultBond.sol lines 11-13)
OBSERVATION: `setBondPrice` and `forfeitBond` are the only functions guarded by `require(msg.sender == inspector, "only inspector")`. (source: PneumaticVaultBond.sol lines 15-17 and 28-29)
INFERENCE: The inspector is the sole privileged role and controls both pricing and forfeiture. (source: PneumaticVaultBond.sol lines 15-17 and 28-29)
OBSERVATION: `forfeitBond` sends `qty * bondPrice` ETH directly to `payable(inspector)` and has no recipient parameter, cap, or separate treasury destination. (source: PneumaticVaultBond.sol lines 28-33)
INFERENCE: A compromised or malicious inspector can direct forfeited bond value to itself without an on-chain limit or independent approval. (source: PneumaticVaultBond.sol lines 28-33)
OBSERVATION: There is no two-step authority transfer, timelock, or role separation in the contract. (source: PneumaticVaultBond.sol lines 1-49)
INFERENCE: Authority handoff cannot be performed safely on-chain; a mistaken or hostile new inspector address would immediately gain full control. (source: PneumaticVaultBond.sol lines 1-49)
OBSERVATION: `forfeitBond` does not check that `qty * bondPrice` is covered by contract ETH balance before the external call. (source: PneumaticVaultBond.sol lines 28-33)
INFERENCE: Forfeiture can revert if the contract lacks sufficient ETH, but this is a custody/availability concern rather than a proven drain. (source: PneumaticVaultBond.sol lines 28-33)

## limits

UNKNOWN: Whether the inspector is an EOA, multisig, or contract, and whether off-chain governance constrains its actions, could not be established from the supplied source. (source: supplied source only; no deployment or governance context provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
