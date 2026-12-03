ANSWER: status=Final; created=2020-04-13; nonceFn=nonces; domainFn=DOMAIN_SEPARATOR

## Observations
OBSERVATION: The page header states "ERC-2612: Permit Extension for EIP-20 Signed Approvals 🎉 Final Standards Track: ERC ERC-2612: Permit Extension for EIP-20 Signed Approvals" (source: https://eips.ethereum.org/EIPS/eip-2612)
OBSERVATION: The page states "Authors Martin Lundfall ( @Mrchico ) Created 2020-04-13 Requires EIP-20 , EIP-712" (source: https://eips.ethereum.org/EIPS/eip-2612)
OBSERVATION: The Specification section lists "function nonces(address owner) external view returns (uint)" among the three new functions compliant contracts must implement (source: https://eips.ethereum.org/EIPS/eip-2612)
OBSERVATION: The Specification section lists "function DOMAIN_SEPARATOR() external view returns (bytes32)" among the three new functions compliant contracts must implement (source: https://eips.ethereum.org/EIPS/eip-2612)
OBSERVATION: The Specification text states "nonces[owner] (before the state update) is equal to nonce", showing nonces returns an owner's current permit nonce (source: https://eips.ethereum.org/EIPS/eip-2612)
OBSERVATION: The keccak256 encoding expression uses "DOMAIN_SEPARATOR" as the domain separator in the signed permit message (source: https://eips.ethereum.org/EIPS/eip-2612)

## Reasoning
INFERENCE: The bare status word is "Final" because the page header explicitly labels the EIP as "Final Standards Track" (source: https://eips.ethereum.org/EIPS/eip-2612)
INFERENCE: The Created date is 2020-04-13 because the page states "Created 2020-04-13" (source: https://eips.ethereum.org/EIPS/eip-2612)
INFERENCE: The function that gives an owner's current permit nonce is "nonces" because the Specification lists function nonces(address owner) external view returns (uint) and the semantics state nonces[owner] is checked before the state update (source: https://eips.ethereum.org/EIPS/eip-2612)
INFERENCE: The function that gives the domain separator is "DOMAIN_SEPARATOR" because the Specification lists function DOMAIN_SEPARATOR() external view returns (bytes32) and the signed message encoding references DOMAIN_SEPARATOR (source: https://eips.ethereum.org/EIPS/eip-2612)

## Limitations
UNKNOWN: No limitation; all four requested items were stated plainly on the consulted page (source: https://eips.ethereum.org/EIPS/eip-2612)
