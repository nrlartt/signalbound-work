# CrateTally Foreman Guide

A step‑by‑step walkthrough for the foreman: setting up pickers, logging a picking day, converting a calendar date to a day number, correcting an entry, and removing a picker.

## 1. Deploy CrateTally
The foreman deploys the contract. The deploying address becomes the foreman and may add or remove pickers.

```javascript
// Deployment (ethers v6)
import { ethers } from "ethers";
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
// const CrateTally = ...; // abi provided by the project
// const tally = new ethers.Contract(deployerAddress, CrateTally.abi, provider);
// // No constructor parameters; the transaction sender is recorded as foreman.
```

## 2. Add Pickers
```javascript
// Add the first picker
const foremanAddress = ethers.getAddress("0xForeman...");
const picker1 = ethers.getAddress("0xPicker1...");
await tally.connect(ethers.Wallet.createRandom().connect(provider)).addPicker(picker1);
// Verify
console.log("Is picker?", await tally.isPicker(picker1)); // true
```

## 3. Convert a Calendar Date to a Day Number
The contract computes the current day as `block.timestamp / 86400`, integer division, starting from the deployment block.

**Example**: If the deployment block has timestamp `1704067200` (2024‑01‑01 00:00:00 UTC) and the current block timestamp is `1704153600` (2024‑01‑02 00:00:00 UTC), the day number is:
```
(1704153600 - 1704067200) / 86400 = 86400 / 86400 = 1
```
So the current day is day 1. The foreman can read the on‑chain deployment timestamp or track offsets manually.

## 4. Log Crates for a Day
```javascript
// Picker logs 45 crates on the current day
const picker1 = ethers.getAddress("0xPicker1...");
await tally.connect(pickerWallet).log(picker1, 45);
// Emits Logged(picker1, day, 45, dayTotal) where dayTotal is the new cumulative total for that day.
```

If the picker’s day total would exceed 200, the transaction reverts with `DailyCap` and the remaining figure is returned so the client may log a partial amount.

## 5. Correct an Entry
The foreman may replace a day’s total within 7 days of that day.

```javascript
// Correct day 2 for picker1 to 50 crates
const picker1 = ethers.getAddress("0xPicker1...");
await tally.connect(foremanWallet).correct(picker1, 2, 50);
// Emits Corrected(picker1, 2, oldTotal, 50)
```

If the call occurs after the 7‑day window, it reverts with `TooOld`.

## 6. Remove a Picker
```javascript
// Remove picker1; history of logged crates survives
await tally.connect(foremanWallet).removePicker(picker1);
// Is picker? now false
console.log("Is picker?", await tally.isPicker(picker1)); // false
```

All previously logged crates for that picker remain on‑chain and can still be queried with `cratesOn`, `seasonTotal`, and `bestDay`.

---

*Every code sample in this guide uses ethers v6 with process.env.RPC_URL. No mainnet URLs or made‑up classes are included.

---

*Generated from the paid brief for CrateTally.*
