# findings-economics.md

## findings

OBSERVATION: claimGrant computes award as (meadowPot[seasonId] * hiveWeight[msg.sender]) / votesSum[seasonId] with no check that votesSum[seasonId] is non-zero (source: MeadowGrantDesk line 53, `uint256 award = (meadowPot[seasonId] * hiveWeight[msg.sender]) / votesSum[seasonId];`)
INFERENCE: If no votes have been cast in a season, votesSum[seasonId] is 0 and the division reverts, so any claim attempt in an unvoted season fails and the user loses the ability to claim that season because claimed[seasonId][msg.sender] is set only after the computation (source: line 53-54 logic)
UNKNOWN: Whether any season can reach claimGrant with zero total votes in practice; the source does not constrain voting participation (source: supplied source, no deployment or usage data)

OBSERVATION: claimGrant sets claimed[seasonId][msg.sender] = true before executing payable(msg.sender).transfer(award) (source: MeadowGrantDesk line 54, `claimed[seasonId][msg.sender] = true;`)
INFERENCE: If the transfer reverts (for example because the recipient is a contract that does not accept ETH), the user's claim eligibility is consumed without any ETH being received, so the user loses the grant award permanently (source: line 54-55 state mutation before external call)
UNKNOWN: Whether claimGrant is ever called with a contract recipient that rejects ETH; the source does not specify recipient types (source: supplied source, no recipient contract data)

OBSERVATION: sweepPot sets meadowPot[seasonId] = 0 before executing treasury.transfer(rem) (source: MeadowGrantDesk line 66-67, `meadowPot[seasonId] = 0; treasury.transfer(rem);`)
INFERENCE: If the treasury transfer reverts, the meadowPot balance is already zeroed in state, so the recorded pot no longer matches the contract's actual ETH balance and the funds are effectively lost (source: line 66-67 state mutation before external call)
UNKNOWN: Whether the treasury address used in practice is a contract that may reject or fail to receive ETH; the source does not name a treasury (source: supplied source, no treasury contract data)

OBSERVATION: meadowPot[seasonId] tracks only ETH sent through fundSeason, while the contract may also hold ETH from other sources or direct transfers (source: MeadowGrantDesk line 39, `meadowPot[seasonId] += msg.value;`)
INFERENCE: Any ETH received by the contract outside fundSeason (for example via selfdestruct or direct transfer) is not reflected in meadowPot, so award calculations based on meadowPot understate the actual distributable balance (source: line 39 funding mechanism)
UNKNOWN: Whether any external ETH can reach the contract outside fundSeason; the source has no receive or fallback function (source: supplied source, no receive/fallback declared)

OBSERVATION: claimGrant does not verify that hiveWeight[msg.sender] is non-zero before computing the award (source: MeadowGrantDesk line 53, `hiveWeight[msg.sender]` used as numerator factor)
INFERENCE: A user with hiveWeight of 0 receives an award of 0 while still marking claimed[seasonId][msg.sender] = true, consuming their claim eligibility for no payout (source: line 53-54 arithmetic and state mutation)
UNKNOWN: Whether users with zero hiveWeight are expected or allowed to call claimGrant; the source does not enforce a minimum weight (source: supplied source, no access policy for claimers)

OBSERVATION: fundSeason allows any caller to add ETH to any seasonId with no cap and no season-boundary check (source: MeadowGrantDesk line 39, `function fundSeason(uint256 seasonId) external payable`)
INFERENCE: A caller can inflate meadowPot for a future or past season, distorting award proportions for that season without authorization limits (source: line 39 unrestricted payable funding)
UNKNOWN: Whether the protocol intends open funding of arbitrary seasonIds or expects off-chain coordination (source: supplied source, no funding policy documented)

## limits

This angle can only see the Solidity source as provided. I cannot check: runtime behaviour with specific recipient or treasury contracts, whether any season reaches zero total votes, whether external ETH reaches the contract outside fundSeason, or the protocol's intended funding and season-boundary policies. Each UNKNOWN line names what was looked at and why it did not answer the question.
