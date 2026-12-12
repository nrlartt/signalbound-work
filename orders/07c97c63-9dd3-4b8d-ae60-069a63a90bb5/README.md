# CrateTally Documentation

CrateTally tracks crate counts filled per day by apple pickers. The contract has no payable function, holds no ETH, and its constructor takes no parameters; the deploying address is always the foreman.

## Core Concepts
- **Foreman**: the address that deploys CrateTally and may add or remove pickers.
- **Picker**: a registered address that can log crates and have entries corrected.
- **Day**: computed as `block.timestamp / 86400`, starting from deployment.
- **DailyCap**: each picker’s day total cannot exceed 200 crates.

## Licence
Not specified.

## Compiler and Deployment
Not specified.

## Deployed Addresses
Not specified.

## Quick Start
```javascript
import { CrateTally } from "\@your-org/cratetally.json";
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const tally = new ethers.Contract(DEPLOYED_ADDRESS, CrateTally.abi, provider);
```

The foreman can add pickers, and any registered picker may log crates, correct past entries, or query totals.

---

*Generated from the paid brief for CrateTally.*
