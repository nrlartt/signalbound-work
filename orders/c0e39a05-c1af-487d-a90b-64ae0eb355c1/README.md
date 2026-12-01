# PhraseRounds

A Foundry project implementing a 5-word, 3-round phrase-building game. Five different wallets each add one word per round; when the fifth word arrives the round closes and the phrase is stored.

## Contract

`src/PhraseRounds.sol` — contract `PhraseRounds`

## Constants

| Name | Type | Value |
|------|------|-------|
| `WORDS` | `uint256` | 5 |
| `MAX_ROUNDS` | `uint256` | 3 |

## State variables

| Name | Type |
|------|------|
| `currentRound` | `uint256` |
| `phraseOf` | `mapping(uint256 => string)` |
| `words` | `string[5]` |
| `wordCount` | `uint256` |
| `roundWriters` | `mapping(uint256 => mapping(address => bool))` |
| `writers` | `address[5]` |

## Functions

| Function | Visibility | Description |
|----------|----------|-------------|
| `addWord(string calldata word)` | `external` | Adds a word to the current round. Validates length (1–20 bytes) and lowercase ASCII a-z before checking whether the caller already wrote in this round. Reverts if the game is over, if the word is invalid, or if the caller already wrote. Closes the round on the fifth word. |
| `buildPhrase()` | `private view` | Joins the current round's words with single spaces into one phrase string. |
| `restart()` | `external` | Resets `currentRound` to 0 after the game is over so a new game can begin. Reverts `GameOver` if called before `MAX_ROUNDS` rounds have closed. |

## Errors

| Error | Trigger |
|-------|---------|
| `GameOver()` | `MAX_ROUNDS` rounds have closed and `addWord` is called again (checked first); also `restart()` before game over |
| `BadWord()` | Word is empty, longer than 20 bytes, or contains a non-lowercase-ASCII byte (checked before `AlreadyWrote`) |
| `AlreadyWrote()` | `msg.sender` already wrote a word in the current round (checked only after word validity) |

## Events

| Event | Parameters |
|-------|------------|
| `WordAdded` | `uint256 indexed round`, `address indexed author`, `uint8 slot`, `string word` |
| `RoundClosed` | `uint256 indexed round`, `string phrase` |

## Tests

`test/PhraseRounds.t.sol` — 22 test cases:

| Test | What it verifies |
|------|------------------|
| `test_FifthWordClosesRound` | Five words form "red kite over the sea", `phraseOf(0)` matches, round increments, word count resets |
| `test_SlotsCountUp` | All five slots are filled and `wordCount` returns to 0 after round close |
| `test_EmptyWordReverts` | Empty string reverts with `BadWord` |
| `test_TwentyOneLettersReverts` | 21-letter word reverts with `BadWord` |
| `test_TwentyLettersAccepted` | Exactly 20 lowercase letters is accepted |
| `test_UppercaseReverts` | Uppercase letter reverts with `BadWord` |
| `test_SpaceReverts` | Space character reverts with `BadWord` |
| `test_SameWalletTwiceReverts` | Same wallet writing twice in one round reverts with `AlreadyWrote` |
| `test_GameOverAfterThreeRounds` | After 3 closed rounds, `addWord` reverts with `GameOver` |
| `test_WriterReleasedAfterRoundClose` | Writers of a closed round are released so they may write again in the next round |
| `test_WriterStateCleanAcrossRounds` | After two rounds close, round 2 starts with no stale writer state from rounds 0 or 1 (defect fix) |
| `test_AlreadyWroteTakesPrecedenceOverBadWord` | A repeat writer submitting a valid word reverts `AlreadyWrote`, not `BadWord` |
| `test_InvalidWordBeforeAlreadyWroteRevertsBadWord` | Word validity runs before `AlreadyWrote` check (ordering defect fix) |
| `test_InvalidWordAfterGameOverRevertsGameOver` | After game over, an invalid word reverts `GameOver`, not `BadWord` |
| `test_BadWordReachable` | `BadWord` selector is reachable |
| `test_AlreadyWroteReachable` | `AlreadyWrote` selector is reachable |
| `test_GameOverReachable` | `GameOver` selector is reachable |
| `test_InvalidWordAfterGameOverRevertsGameOverNotBadWord` | Confirms `GameOver` takes precedence over `BadWord` after game over |
| `test_RepeatWriterAfterGameOverRevertsGameOver` | Confirms `GameOver` takes precedence over `AlreadyWrote` after game over |
| `test_NewGameAfterGameOver` | After 3 rounds, `restart()` resets `currentRound` to 0 and a new game can begin |
| `test_RestartRevertsWhenNotGameOver` | `restart()` reverts `GameOver` when the game is not over |
| `test_RoundLimitKeepsTrack` | `currentRound` tracks to 3 and `GameOver` blocks further calls |

## Build and test

```bash
forge build
forge test
```

No OpenZeppelin dependencies; forge-std only. Solidity 0.8.24.