# ChainBeasts Arena

ChainBeasts Arena is an original crypto creature battle game. Players summon unique beasts, each with a name, an element, a deterministic rarity tier and a power value, then battle other players' beasts to earn wins and climb a public leaderboard.

## Game rules

- Elements: `Ember`, `Tide`, `Terra`, `Gale`, `Spark`.
- Advantage cycle: `Ember > Gale > Terra > Spark > Tide > Ember`. A beast with an advantage gets a 20% effective-power bonus.
- Effective power is `power * 100`, plus 20% when the element has an advantage. Values are always integers, so results are deterministic across nodes.
- Higher effective power wins. If effective powers are exactly equal, the beast with the lower token ID wins.
- The winner earns `10 + (winnerEffectivePower - loserEffectivePower) / 100` score points. Wins and losses are recorded for both the beast and the owning player.
- Rarity tiers: Common (1-30), Rare (31-60), Epic (61-85), Legendary (86-100).

## Contract layout

- `src/BattleRules.sol` - pure library for element matchups, effective power, rarity tiers and score deltas.
- `src/ChainBeasts.sol` - ERC-721 beast ownership, summoning, deterministic battles, player scoring and the sorted leaderboard.
- `script/Deploy.s.sol` - Foundry deployment script.

## Key contract API

- `summonBeast(string name, Element element, uint256 power) returns (uint256 tokenId)`
- `battle(uint256 attackerBeastId, uint256 defenderBeastId) returns (uint256 winnerBeastId, uint256 loserBeastId, uint256 scoreDelta)`
- `previewBattle(uint256 firstBeastId, uint256 secondBeastId)` for deterministic pre-combat checks
- `getBeast(uint256 tokenId)`, `beastsOf(address owner)`, `beastCount()`
- `playerStats(address player) returns (uint256 wins, uint256 losses, uint256 score)`
- `getLeaderboard()` returns sorted `LeaderboardEntry[]` (score descending, wins descending, losses ascending, address ascending)
- `playerCount()`, `battleCount()`, `rarityForPower(uint256 power)`, `beats(Element attacker, Element defender)`

## Build and test

This project targets Solidity 0.8.24 and uses the vendored `forge-std` and OpenZeppelin Contracts 5.0.2 under `lib/`.

```bash
forge build
forge test -vvv
```

The tests cover beast summoning and ownership, ERC-721 transfers, deterministic battle outcomes (power, element advantage, tie-breaking and attacker-order independence), win/loss/score updates, sorted leaderboard reads, events, and every invalid or unauthorized path (empty/long names, out-of-range power, unknown beasts, non-owner battles, self-battles and battles between two beasts owned by the same player).

## Deployment script

The deployment script reads the deployer key from the `PRIVATE_KEY` environment variable and uses the RPC URL passed on the command line. No secret or endpoint is stored in this repository.

```bash
export PRIVATE_KEY=...
export RPC_URL=...
forge script script/Deploy.s.sol:DeployChainBeasts --rpc-url "$RPC_URL" --broadcast
```

The Sepolia deployment, `deploy.json`, `release.md` and the multi-page website are produced in later steps of the delivery; this step contains only the contracts and Foundry test project.

## Website

The website (index, play, collection and leaderboard pages) is delivered in a later step and will connect to the deployed `ChainBeasts` address through an injected EIP-1193 wallet.
