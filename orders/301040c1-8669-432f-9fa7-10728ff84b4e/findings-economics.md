# findings-economics.md

## findings

OBSERVATION: topUp divides msg.value by totalStaked before multiplying by 1e12, so when totalStaked is large, a top-up smaller than totalStaked adds zero accPerShare (source: BoilerFund.sol line 24-26)
OBSERVATION: topUp only updates accPerShare when totalStaked > 0; if totalStaked is 0, the top-up is stranded and never increases accPerShare (source: BoilerFund.sol line 23-26)
OBSERVATION: pending calculates staked[who] * accPerShare / 1e12 - debt[who]; if debt is uninitialized (0), a newcomer can claim rewards earned before their stake (source: BoilerFund.sol line 30-33)
OBSERVATION: unstake transfers amount to the caller before reducing staked[msg.sender] and totalStaked; if the contract calls back, the underflow of totalStaked - amount can revert or roll back (source: BoilerFund.sol line 37-43)
OBSERVATION: sweep transfers address(this).balance to to, which includes all staked ETH plus any unclaimed rewards still in the contract (source: BoilerFund.sol line 46-48)
OBSERVATION: lastTopUp is set to block.timestamp on every topUp; sweep requires block.timestamp > lastTopUp + 30 days, so a keeper who never tops up cannot trigger sweep (source: BoilerFund.sol line 27-28, 45-48)
OBSERVATION: claim sends msg.sender.call{value: p}("") before updating debt[msg.sender]; if the call reverts, debt remains unchanged and the user loses the sent ETH (source: BoilerFund.sol line 35-39)
OBSERVATION: claim uses staked[msg.sender] * accPerShare / 1e12 to set debt; if accPerShare has not been updated for new stakes, debt is set incorrectly (source: BoilerFund.sol line 38-39)
OBSERVATION: debt[who] is subtracted in pending; if a user unstakes and later claims, the unsubtracted debt can cause a negative pending result or block claims (source: BoilerFund.sol line 33, 42-43)

## limits

UNKNOWN: Whether a keeper can be forced to trigger sweep by strategic top-up timing or whether stakers can protect their funds after a sweep (source: supplied brief; no external state or keeper behavior model provided)
