# ChainBeasts Arena — Release Package

## Deployment status

**Not deployed by this package.** The customer signs the deployment with their own wallet. No deployed address, deployer address or transaction hash is claimed here; record them after the customer's transaction confirms.

## 1. Which contract goes live

**`ChainBeasts`** (`src/ChainBeasts.sol`).

- `BattleRules` (`src/BattleRules.sol`) is a Solidity library compiled into the project. It is **not** deployed as a separate contract.
- `ChainBeasts` is the only contract to deploy.

## 2. Network

**Ethereum Sepolia**

- Chain ID: **11155111**
- Network name: `sepolia`

## 3. Constructor arguments and types

The compiled constructor is:

```text
ChainBeasts()
```

- Constructor arguments: **none** (`constructorArguments: []`).
- The constructor in `src/ChainBeasts.sol` calls `ERC721("ChainBeasts", "CBST")` internally and accepts no parameters.
- No linked-library address is required: `BattleRules` only defines `internal` functions, so it is inlined into `ChainBeasts` bytecode.

## 4. Prerequisites before running the command

1. Install Foundry (`forge`) and confirm the project compiles and the tests pass:

   ```bash
   forge build
   forge test -vvv
   ```

2. Have an Ethereum Sepolia wallet/account with Sepolia ETH for gas. The customer signs the deployment with this account.
3. Have an Ethereum Sepolia RPC URL.
4. Set the deployer key in your shell environment for the duration of the command only. The deployment script reads `PRIVATE_KEY` via `vm.envUint("PRIVATE_KEY")`; no key, mnemonic or credential is stored in this repository or in this release package. Do not commit or paste a real key into any file.

The verified order payer address is `0x9ec5647F6F553cFC734c3E8D54B6c0C36585E3e6`. This package does not claim that address signed the deployment or must be the deployer; the deployment is signed by whichever wallet the customer uses.

## 5. Command to run

From the project root:

```bash
export RPC_URL="<your Ethereum Sepolia RPC URL>"
export PRIVATE_KEY="<your own deployer key, set in your shell only>"
forge script script/Deploy.s.sol:DeployChainBeasts --rpc-url "$RPC_URL" --broadcast
```

The script `script/Deploy.s.sol` (`contract DeployChainBeasts`) executes:

```solidity
vm.startBroadcast(deployerPrivateKey);
chainBeasts = new ChainBeasts();
vm.stopBroadcast();
```

After it completes, copy the broadcast transaction hash and deployed contract address into your records. The transaction receipt must show status `1` (success).

## 6. What to check once the contract is there

Replace `<DEPLOYED_ADDRESS>` with the address emitted by `forge script` and `<TRANSACTION_HASH>` with the deployment transaction hash.

1. **Code is present on Sepolia:**

   ```bash
   cast code <DEPLOYED_ADDRESS> --rpc-url "$RPC_URL"
   ```

   Expected: non-empty bytecode (`0x` followed by bytecode), not `0x`.

2. **ERC-721 identity:**

   ```bash
   cast call <DEPLOYED_ADDRESS> "name()(string)" --rpc-url "$RPC_URL"
   cast call <DEPLOYED_ADDRESS> "symbol()(string)" --rpc-url "$RPC_URL"
   ```

   Expected: `ChainBeasts` and `CBST`.

3. **Fresh-state counters:**

   ```bash
   cast call <DEPLOYED_ADDRESS> "beastCount()(uint256)" --rpc-url "$RPC_URL"
   cast call <DEPLOYED_ADDRESS> "battleCount()(uint256)" --rpc-url "$RPC_URL"
   cast call <DEPLOYED_ADDRESS> "playerCount()(uint256)" --rpc-url "$RPC_URL"
   ```

   Expected on a fresh deployment: `0`, `0`, `0`.

4. **Read-only rule checks:**

   ```bash
   cast call <DEPLOYED_ADDRESS> "rarityForPower(uint256)(uint8)" 42 --rpc-url "$RPC_URL"
   cast call <DEPLOYED_ADDRESS> "beats(uint8,uint8)(bool)" 0 3 --rpc-url "$RPC_URL"
   ```

   Expected: rarity `1` (`Rare` for power 42), and `true` for `Ember` (0) beating `Gale` (3).

5. **Transaction receipt:**

   ```bash
   cast receipt <TRANSACTION_HASH> --rpc-url "$RPC_URL"
   ```

   Expected: `status 1` and a contract address matching `<DEPLOYED_ADDRESS>`.

6. **Record the deployment** in your own release records: deployed address, deployer address, transaction hash and block number. Do not edit this package to imply a deployment that has not happened.

## 7. What the contract is for

`ChainBeasts` is the on-chain game contract for **ChainBeasts Arena**:

- It is an ERC-721 collection of beasts. Each beast stores a name, an element, a deterministic rarity tier, a power value, wins and losses.
- `summonBeast(name, element, power)` mints a beast to the caller. Names must be 1–32 bytes; power must be 1–100.
- `battle(attackerBeastId, defenderBeastId)` resolves a deterministic battle between the caller's beast and another player's beast, records wins/losses for beasts and players, awards score to the winner and emits `BattleResolved`.
- `previewBattle(firstBeastId, secondBeastId)` previews the same deterministic outcome without changing state.
- `getBeast`, `beastsOf`, `beastCount`, `playerStats`, `playerCount`, `battleCount`, `getLeaderboard`, `rarityForPower` and `beats` expose the game and leaderboard data.
- Battle rules live in `BattleRules`: elements cycle `Ember > Gale > Terra > Spark > Tide > Ember`; an elemental advantage gives a 20% effective-power bonus; higher effective power wins; exact ties go to the lower token ID; the winner scores `10 + (winnerEffectivePower - loserEffectivePower) / 100`.
- The leaderboard is sorted by score descending, wins descending, losses ascending, then address ascending.

## Safety notes

- Never commit `PRIVATE_KEY`, a mnemonic or an RPC credential.
- Do not reuse a mainnet key on Sepolia.
- If the script fails, check the RPC URL, chain ID (`11155111`), deployer ETH balance and that `PRIVATE_KEY` is set only in your shell.
