# findings-permissions.md

# findings-permissions.md

## summary

I read the SkateLend source from the access-control angle: every function, role, and path that skips authorization, plus the constructor's initial role assignment. I did not produce the merged audit.md or the other three specialist notes; those belong to later steps.

## findings

OBSERVATION: The constructor sets `treasurer = msg.sender`, making the deployer the sole treasurer with no other roles defined. (source: SkateLend.sol lines 22-27)

OBSERVATION: `setPrice(uint256 p)` at line 30 requires `msg.sender == treasurer`, so only the treasurer can set `ethPrice`, including to 0 or any manipulated value. (source: SkateLend.sol lines 30-33)

OBSERVATION: `deposit()` at line 36 is external and payable with no access control; anyone can deposit ETH as collateral for `msg.sender`. (source: SkateLend.sol lines 36-38)

OBSERVATION: `borrow(uint256 amount)` at line 40 is external with no access control; any caller can increase `debt[msg.sender]` and receive rink tokens. (source: SkateLend.sol lines 40-44)

OBSERVATION: `repay(uint256 amount)` at line 46 is external with no access control; any caller can repay debt for `msg.sender` using `msg.sender`'s token allowance. (source: SkateLend.sol lines 46-48)

OBSERVATION: `withdraw(uint256 amount)` at line 50 is external with no access control; any caller can withdraw `msg.sender`'s collateral after sending ETH first. (source: SkateLend.sol lines 50-55)

OBSERVATION: `healthy(address who)` at line 57 is a public view with no access control; anyone can read any account's health status. (source: SkateLend.sol lines 57-59)

OBSERVATION: `liquidate(address who, uint256 repayAmount)` at line 61 is external with no access control; any caller can liquidate any `who` that is not healthy. (source: SkateLend.sol lines 61-69)

INFERENCE: The treasurer role is a single-point trust boundary: compromise of the treasurer key allows arbitrary `ethPrice` changes that can force liquidations or enable over-borrowing across all members. (source: observations at lines 22-27 and 30-33)

INFERENCE: `borrow`, `repay`, `withdraw`, and `liquidate` operate on `msg.sender`'s own balances or any `who` with no role checks, so there is no role-based gating beyond the treasurer on `setPrice`. (source: observations at lines 40-44, 46-48, 50-55, and 61-69)

UNKNOWN: Whether the deployed constructor's `msg.sender` is an EOA, a multisig, or a governance contract cannot be determined from source alone. (source: SkateLend.sol lines 22-27; no deployment context supplied)

UNKNOWN: Whether `rinkToken` enforces its own access controls on `transfer` and `transferFrom` cannot be determined from the `IERC20Lite` interface. (source: SkateLend.sol lines 4-8 and 43, 47, 64)
