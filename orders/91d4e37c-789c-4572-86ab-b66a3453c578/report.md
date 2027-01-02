# Technical Comparison: EIP-2981 and EIP-4626

## Observations
OBSERVATION: EIP-2981 specifies royaltyInfo() to retrieve royalty payment information, returning how much to pay to which address for a given sale price, and implementers must calculate a percentage of the sale price. (source: https://eips.ethereum.org/EIPS/eip-2981)
OBSERVATION: EIP-2981 states royalty payment must be voluntary because transfer mechanisms such as transferFrom() do not always imply a sale, and the actual funds transfer is something the marketplace should execute. (source: https://eips.ethereum.org/EIPS/eip-2981)
OBSERVATION: EIP-2981 states subsequent invocations of royaltyInfo() may return a different royaltyAmount, and marketplaces should not send a zero-value transaction if royaltyAmount is 0. (source: https://eips.ethereum.org/EIPS/eip-2981)
OBSERVATION: EIP-2981 requires EIP-165 and shows checking support via supportsInterface with the ERC-2981 interface ID. (source: https://eips.ethereum.org/EIPS/eip-2981)
OBSERVATION: EIP-4626 defines tokenized Vaults representing shares of a single underlying EIP-20 token and requires EIP-20 metadata extensions. (source: https://eips.ethereum.org/EIPS/eip-4626)
OBSERVATION: EIP-4626 specifies methods including asset(), totalAssets(), convertToShares(), convertToAssets(), maxDeposit(), and maxMint(), with stated return/behavior constraints. (source: https://eips.ethereum.org/EIPS/eip-4626)
OBSERVATION: EIP-4626 states convertToShares must round down towards 0, must not reflect slippage or other on-chain conditions in the ideal conversion, and must not revert unless due to integer overflow caused by an unreasonably large input. (source: https://eips.ethereum.org/EIPS/eip-4626)
OBSERVATION: EIP-4626 states maxDeposit must return 2**256 - 1 if there is no limit, and maxMint must factor in global and user-specific limits, return 0 if mints are entirely disabled, and return 2**256 - 1 if there is no limit. (source: https://eips.ethereum.org/EIPS/eip-4626)
OBSERVATION: EIP-4626 defines fees and slippage and notes Vaults may implement EIP-2612 for approvals. (source: https://eips.ethereum.org/EIPS/eip-4626)

## Inferences
INFERENCE: For dimension 1 (core interface methods and return semantics), EIP-2981 is centered on royaltyInfo() returning recipient and royalty amount for a sale price, while EIP-4626 is centered on asset/share accounting and conversion/limit methods with explicit return constraints. (source: https://eips.ethereum.org/EIPS/eip-2981; https://eips.ethereum.org/EIPS/eip-4626)
INFERENCE: For dimension 2 (onchain enforcement vs advisory signaling), EIP-2981 is advisory signaling because royalty payment is voluntary and marketplace-executed, whereas EIP-4626 defines onchain vault method semantics for deposits, withdrawals, conversions, and limits. (source: https://eips.ethereum.org/EIPS/eip-2981; https://eips.ethereum.org/EIPS/eip-4626)
INFERENCE: For dimension 3 (rounding/precision and security considerations), EIP-2981 raises consistency/gas considerations (variable royaltyAmount, avoid zero-value transfers), while EIP-4626 addresses rounding, overflow, slippage/fees, and limit handling in method semantics. (source: https://eips.ethereum.org/EIPS/eip-2981; https://eips.ethereum.org/EIPS/eip-4626)
INFERENCE: For dimension 4 (ecosystem composability), EIP-2981 composes via EIP-165 interface detection across NFT marketplaces, while EIP-4626 composes via standardized EIP-20 vault shares and a common vault API for integrators. (source: https://eips.ethereum.org/EIPS/eip-2981; https://eips.ethereum.org/EIPS/eip-4626)

## Comparison Table
| Dimension | EIP-2981 (NFT Royalty Standard) | EIP-4626 (Tokenized Vault Standard) |
|---|---|---|
| 1) Core interface methods and return semantics | royaltyInfo() returns royalty recipient and royalty amount for a sale price; amount is a percentage of sale price. (source: https://eips.ethereum.org/EIPS/eip-2981) | asset(), totalAssets(), convertToShares(), convertToAssets(), maxDeposit(), maxMint() define underlying asset, managed assets, conversions, and deposit/mint limits with specified return rules. (source: https://eips.ethereum.org/EIPS/eip-4626) |
| 2) Onchain enforcement vs advisory signaling | Advisory signaling: royalty payment is voluntary; marketplace executes transfer; transfers may not imply a sale. (source: https://eips.ethereum.org/EIPS/eip-2981) | Onchain-standardized vault API semantics for accounting/conversion/limits; implementation executes vault operations under these rules. (source: https://eips.ethereum.org/EIPS/eip-4626) |
| 3) Rounding/precision and security considerations | Percentage-based royalty calculation; royaltyAmount may vary across calls; avoid zero-value royalty transfers. (source: https://eips.ethereum.org/EIPS/eip-2981) | convertToShares rounds down, excludes slippage/fees in ideal conversion, and must not revert except unreasonable-input overflow; maxDeposit/maxMint encode limit/disabled cases. (source: https://eips.ethereum.org/EIPS/eip-4626) |
| 4) Ecosystem composability | Uses EIP-165 supportsInterface for marketplace detection; intended for broad NFT marketplace support. (source: https://eips.ethereum.org/EIPS/eip-2981) | Extends EIP-20 share tokens, requires metadata, may use EIP-2612; standard API lowers integration effort for yield-bearing vaults. (source: https://eips.ethereum.org/EIPS/eip-4626) |

## Unread sources and limitations
UNKNOWN: The full text beyond the provided excerpts and targeted passages was not inspected in this step, so any method details or security considerations not present in those excerpts remain unestablished. (source: worker-provided excerpts for https://eips.ethereum.org/EIPS/eip-2981 and https://eips.ethereum.org/EIPS/eip-4626)
UNKNOWN: No implementation, audit, or marketplace adoption data was fetched, so real-world enforcement and ecosystem usage beyond the EIP text are not established. (source: worker fetch result for the two supplied sources only)

## Sources
- https://eips.ethereum.org/EIPS/eip-2981
- https://eips.ethereum.org/EIPS/eip-4626
