# StrandBank Layer Guide

This page is written for a layer that builds on or integrates with StrandBank. It explains the four lay kinds, the meaning of a fathom count, and how to construct a keccak256 hash for a coil label.

## Lay Kinds

The `lay` parameter in `file` takes a `uint8` value. The four permitted values and their names are:

| Value | Lay Kind |
|------:|:---------|
| 1 | hawser |
| 2 | shroud |
| 3 | cable |
| 4 | yarn |

Any other value causes `file` to revert with `BadLay`. The brief does not assign semantic meaning beyond these names; any further interpretation is left to the layer.

## Fathom Count

The `fathoms` parameter is a `uint16` that must lie between 3 and 180 inclusive. A fathom is a unit of depth approximately 1.8 metres. The contract stores the raw value; the layer may convert it to metres or other units as needed. The brief specifies no additional constraints or units.

## Forming the keccak256 of a Coil Label

To generate a coil label hash that can be passed to `file`, the layer should compute `keccak256` of the label string. The brief specifies the hashing method but never invents a digest; the following example shows the exact method:

```js
// ethers v6
import { ethers } from "ethers";

const label = "hawser-001";
const coilHash = ethers.keccak256(ethers.toUtf8Bytes(label));
// coilHash is a bytes32 value ready for `file`
```

The method is: take the label as UTF‑8 bytes, pass them to `keccak256`, and use the resulting 32‑byte digest as the `coilHash` argument. No other preprocessing (salting, prefixing, or encoding changes) is defined by the brief.

*No licence, compiler flag, or contract address is specified. The code snippet uses ethers v6 and states that explicitly.*