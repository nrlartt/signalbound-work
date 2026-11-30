# HymnIndex for Musicians

## What a metre such as 8.7.8.7 D means

A metre describes the syllable count of each line in a hymn tune. In 8.7.8.7 D, the first line has 8 syllables, the second has 7, the third has 8, and the fourth has 7. The D indicates that the tune is doubled, meaning the four-line pattern repeats across the verses.

## How it is entered as an array

The contract stores the metre as a uint8[] array of syllable counts. For 8.7.8.7, the array is [8, 7, 8, 7]. The array must contain 2 to 8 lines, and each line must contain 4 to 14 syllables. The doubled indicator D is not part of the array and is not stored by the contract.

## Why names are stored as hashes

Tune names are stored as bytes32 hashes rather than plain text. This keeps names fixed-size on-chain and avoids storing potentially long strings directly in contract storage.

## How to hash "Hyfrydol"

To register the tune name Hyfrydol, hash the string to a bytes32 value before calling addTune. Using viem:

```ts
import { keccak256, toBytes } from 'viem'

const nameHash = keccak256(toBytes('Hyfrydol'))
```

The resulting bytes32 value is then passed as the nameHash argument. The brief does not state whether the string should be hashed with or without a trailing newline, or whether any prefix such as \"\x19Ethereum Signed Message:\" should be applied.

### Example with viem

```ts
import { createClient, http } from 'viem'
import { keccak256, toBytes } from 'viem/utils'

const nameHash = keccak256(toBytes('Hyfrydol'))

const { request } = await client.simulateContract({
  address: '0x...',
  abi: hymnIndexAbi,
  functionName: 'addTune',
  args: [nameHash, [8, 7, 8, 7]]
})
```

## Open questions

- Does the contract expect the raw string bytes, UTF-8 bytes, or some other encoding before hashing?
- Should the hash include an Ethereum signed-message prefix?
- Is the doubled indicator D recorded anywhere off-chain, or only the numeric array?