# findings-permissions.md

# findings-permissions.md

## summary

I read the WeatherCover source for every access control, role, and path that skips one, and recorded each permission-relevant observation, inference, and unknown with its source line, ranked worst first. This step did not produce the merged panel.md table or resolve reviewer disagreements.

## findings

OBSERVATION: The constructor sets admin = msg.sender and reporter = _reporter, so the deploying account is the sole admin and the constructor argument is the sole reporter. (source: WeatherCover.sol lines 31-33)

OBSERVATION: buy is external and payable with no access restriction, so any account can purchase a policy for any day. (source: WeatherCover.sol line 36)

OBSERVATION: buy does not check whether reported[day] is already true, so a policy can be bought for a day whose rainfall has already been reported. (source: WeatherCover.sol lines 36-43)

OBSERVATION: buy does not check whether a policy already exists for the same holder and day, so duplicate policies for the same day are possible. (source: WeatherCover.sol lines 36-43)

OBSERVATION: report is external and requires msg.sender == reporter, so only the reporter can record rainfall for a day. (source: WeatherCover.sol line 46)

OBSERVATION: report overwrites rainfallMm[day] and sets reported[day] = true with no time lock, no previous-value check, and no event emitted, so the reporter can rewrite a day's rainfall after the fact without any on-chain notice. (source: WeatherCover.sol lines 46-49)

OBSERVATION: claim is external with no access restriction, so anyone can call claim for any policy id regardless of whether they are the holder. (source: WeatherCover.sol line 52)

OBSERVATION: claim calls payable(p.holder).transfer(p.cover) before setting p.paid = true, so a reentrant fallback in the holder contract could re-enter claim before the paid flag is set. (source: WeatherCover.sol lines 58-60)

OBSERVATION: transfer forwards only a 2300-gas stipend to the recipient, so if p.holder is a contract whose fallback requires more than 2300 gas, the transfer reverts and the claim cannot complete. (source: WeatherCover.sol line 59)

OBSERVATION: withdraw is external and requires msg.sender == admin, so only the admin can withdraw, and it transfers the requested amount from the contract balance without checking that reserved funds backing open policies remain. (source: WeatherCover.sol lines 65-68)

OBSERVATION: setReporter is external and requires msg.sender == admin, so only the admin can change the reporter, and no event is emitted on the change. (source: WeatherCover.sol lines 62-64)

OBSERVATION: reserved is only increased in buy and never decreased in claim or anywhere else, so reserved capacity shrinks forever after payouts and for expired policies. (source: WeatherCover.sol lines 41 and 58-60)

OBSERVATION: policies is a public dynamic array with no bound and no removal, so it grows unboundedly as policies are bought. (source: WeatherCover.sol lines 29 and 42)

OBSERVATION: fund is external and payable with no body and no access restriction, so anyone can send ether to the contract with no recorded credit. (source: WeatherCover.sol line 35)

INFERENCE: Because buy requires msg.value * 10 >= cover, the premium is exactly 10 percent of cover with no pricing by risk, and any account can pay it. (source: WeatherCover.sol line 38)

INFERENCE: Because claim has no holder check, a non-holder can trigger a payout to p.holder for a policy they do not own. (source: WeatherCover.sol lines 52-60)

INFERENCE: Because withdraw has no cap tied to reserved or open policies, the admin can drain funds that back open policies, potentially leaving insufficient balance to pay future valid claims. (source: WeatherCover.sol lines 65-68)

INFERENCE: Because setReporter has no event and no timelock, the reporter role (a single trusted key) can be changed silently by the admin. (source: WeatherCover.sol lines 62-64)

UNKNOWN: Whether the deployer intended _reporter to be a multi-signature or time-locked contract cannot be established from the source alone. (source: constructor line 31-33; no role documentation supplied)

UNKNOWN: Whether off-chain monitoring or off-chain pricing is intended to supplement the on-chain 10 percent flat premium cannot be established from the source alone. (source: buy line 38; no pricing specification supplied)

UNKNOWN: The exact gas cost of a typical holder fallback and whether 2300 gas is sufficient cannot be established without compiling and simulating recipient contracts. (source: claim line 59; no recipient contract supplied)

UNKNOWN: Whether any policy has expired or what expiry means for this contract cannot be established, because no expiry field or block.timestamp comparison exists in the source. (source: Policy struct lines 4-9; no expiry logic present)

## limits

I could not check off-chain role governance, intended pricing policy, intended expiry semantics, or recipient contract gas requirements, because none of those are present in the supplied source.
