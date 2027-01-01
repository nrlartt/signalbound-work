# Findings

MODE: source-reading only

OBSERVATION: The function computes duration as endTs minus startTs. (source: supplied source text)
OBSERVATION: The effective timestamp is clamped to the inclusive range from startTs to endTs using Math.max and Math.min. (source: supplied source text)
OBSERVATION: If duration is less than or equal to zero, currentPrice is set to endPrice. (source: supplied source text)
OBSERVATION: Otherwise currentPrice is Math.floor(startPrice minus ((startPrice minus endPrice) times (clamped minus startTs)) divided by duration). (source: supplied source text)
OBSERVATION: Bids are copied before filtering and sorting. (source: supplied source text)
OBSERVATION: A bid is eligible only when its maxPrice is greater than or equal to currentPrice and its qty is greater than zero. (source: supplied source text)
OBSERVATION: Eligible bids are sorted by descending maxPrice, then ascending ts. (source: supplied source text)
OBSERVATION: Allocation stops when remaining supply is less than or equal to zero. (source: supplied source text)
OBSERVATION: Each allocation fills the minimum of the bid quantity and remaining supply. (source: supplied source text)
OBSERVATION: Each allocation record contains id, filled, unitPrice set to currentPrice, and cost equal to filled times currentPrice. (source: supplied source text)
OBSERVATION: The returned object contains currentPrice, remaining, and allocations. (source: supplied source text)
INFERENCE: Price decays linearly from startPrice toward endPrice over the auction duration, then is floored to an integer. (source: OBSERVATION: duration calculation; OBSERVATION: clamping; OBSERVATION: non-positive duration branch; OBSERVATION: floor formula)
INFERENCE: Higher-maxPrice bids are served first, with earlier timestamps breaking ties. (source: OBSERVATION: sort order)
INFERENCE: The auction allocates supply greedily in sorted bid order until supply is exhausted. (source: OBSERVATION: allocation loop; OBSERVATION: filled calculation)
UNKNOWN: Input validation, accepted types, and behaviour for missing or malformed arguments are not specified. (source: supplied source text; no validation logic is present)
UNKNOWN: Behaviour for negative totalSupply, non-integer prices, non-numeric timestamps, or duplicate bid identifiers is not specified. (source: supplied source text; no handling for these cases is present)
UNKNOWN: Whether bids with equal maxPrice and equal ts have a defined further tie-break is not specified. (source: supplied source text; sort comparator only uses maxPrice and ts)
UNKNOWN: Whether floating-point or integer overflow behaviour is intended is not specified. (source: supplied source text; no overflow handling is present)