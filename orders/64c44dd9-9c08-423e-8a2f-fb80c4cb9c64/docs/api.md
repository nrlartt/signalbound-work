# HymnIndex API

## addTune

Registers a new hymn tune.

### Inputs

- nameHash: bytes32 — the hash of the tune name
- metre: uint8[] — the metre as an array of syllable counts per line

### Outputs

- tune number: uint256 — the assigned tune number, starting at 1

### Failure cases

- NoName: reverts if nameHash is zero
- BadLength: reverts unless metre has 2 to 8 lines
- BadLine(uint256 index): reverts if metre[index] is outside 4 to 14 syllables
- Duplicate: reverts if nameHash already exists

### Example with viem

```ts
import { createClient, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

const account = privateKeyToAccount('0x...')
const client = createClient({
  account,
  chain: mainnet,
  transport: http()
})

const { request } = await client.simulateContract({
  address: '0x...',
  abi: hymnIndexAbi,
  functionName: 'addTune',
  args: [nameHash, [8, 7, 8, 7]]
})

const hash = await client.writeContract(request)
```

## tuneOf

Retrieves the stored details for a tune number.

### Inputs

- n: uint256 — the tune number

### Outputs

- adder: address — the address that added the tune
- time: uint256 — the block timestamp when the tune was added
- nameHash: bytes32 — the stored name hash
- metre: uint8[] — the stored metre array

If no tune exists for n, the function returns UnknownTune.

### Failure cases

None specified beyond the UnknownTune return for an unknown tune number.

### Example with viem

```ts
const [adder, time, nameHash, metre] = await client.readContract({
  address: '0x...',
  abi: hymnIndexAbi,
  functionName: 'tuneOf',
  args: [1n]
})
```

## numberOf

Looks up the tune number for a name hash.

### Inputs

- nameHash: bytes32 — the hash of the tune name

### Outputs

- tune number: uint256 — the tune number, or 0 if the name hash is not registered

### Failure cases

None specified.

### Example with viem

```ts
const tuneNumber = await client.readContract({
  address: '0x...',
  abi: hymnIndexAbi,
  functionName: 'numberOf',
  args: [nameHash]
})
```

## tuneCount

Returns the total number of registered tunes.

### Inputs

None.

### Outputs

- count: uint256 — the number of tunes registered

### Failure cases

None specified.

### Example with viem

```ts
const count = await client.readContract({
  address: '0x...',
  abi: hymnIndexAbi,
  functionName: 'tuneCount',
  args: []
})
```

## Open questions

- The deployed contract address is not specified.
- The exact ABI JSON is not provided in the brief.