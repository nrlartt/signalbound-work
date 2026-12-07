# findings-economics.md

## findings

OBSERVATION: Donations when totalStaked is 0 accumulate undistributed without updating accPerStake, so a later stake inherits the full undistributed amount and claims rewards on a zero stake (source: RotaPool.sol line 39-41)
OBSERVATION: accPerStake arithmetic uses unchecked addition when totalStaked > 0; a donation of 1 ETH with 100 staked adds 1e10 to accPerStake, but if accPerStake already holds large prior increments the sum can exceed 2**256-1 wrapping (source: RotaPool.sol line 43-45)
OBSERVATION: pending calculation (staked[who] * accPerStake) / ACC - debt[who] can underflow when debt[who] exceeds the product staked[who] * accPerStake, producing a wrapped uint256 result (source: RotaPool.sol line 7)
OBSERVATION: stake sets debt[msg.sender] = (msg.value * accPerStake) / ACC, so a top-up stake after donations accrues rewards on the full accumulated accPerStake without crediting the prior donor's share (source: RotaPool.sol line 56-58)
OBSERVATION: claim() transfers pending(msg.sender) before updating debt[msg.sender], so a reentrant call can withdraw more than the user's actual pending share (source: RotaPool.sol line 63-68)
OBSERVATION: unstake() transfers amount + pending(msg.sender) before reducing staked[msg.sender] and totalStaked, so if pending reads stale state the withdrawal pulls funds the contract no longer owes (source: RotaPool.sol line 70-77)
OBSERVATION: emergencyExit transfers staked[msg.sender] without clearing debt[msg.sender] or resetting stakedAt, so a user who exits early leaves debt intact and the seven-day lock timer untouched (source: RotaPool.sol line 79-84)
OBSERVATION: setWarden requires staked[msg.sender] * 2 > totalStaked, but a borrow of any address's stake can briefly satisfy the majority check, allowing replacement of the warden (source: RotaPool.sol line 87-91)
OBSERVATION: rescue transfers warden's balance without checking whether the amount exceeds the warden's actual stake or the pool's solvency, so the warden can abscond with principal meant for stakers (source: RotaPool.sol line 93-96)
OBSERVATION: flushUndistributed adds (undistributed * ACC) / totalStaked to accPerStake but never clears undistributed, so repeated calls credit the same undistributed amount multiple times (source: RotaPool.sol line 47-50)
OBSERVATION: undistributed never resets to zero after flushUndistributed, so any subsequent donate when totalStaked == 0 adds to an ever-growing undistributed that can be claimed again (source: RotaPool.sol line 39-50, 47-50)

## limits

UNKNOWN: Whether the accPerStake overflow in donate() when totalStaked > 0 can be triggered in practice without a prior large accumulation; the arithmetic path is (msg.value * ACC) / totalStaked which for typical values stays within bounds, but a pathological state after many donations cannot be ruled out from static analysis alone (source: supplied brief and RotaPool.sol lines 43-45)
