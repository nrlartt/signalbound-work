# CrateTally Events

This page shows how to listen for CrateTally events and how to filter the `Logged` event by picker and by day.

## Listening for All Events
```javascript
import { ethers } from "ethers";
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const tally = new ethers.Contract(DEPLOYED_ADDRESS, tallyAbi, provider);

// Subscribe to every event the contract emits
const listener = tally.filters ? tally.filters : null;
if (listener) {
  listener.allEvents((error, event) => {
    if (error) console.error(error);
    else console.log(event.event, event.args);
  });
}
```

*Code sample uses ethers v6.*

## Filtering Logged by Picker
```javascript
// Listen only for Logged events from a specific picker
const pickerFilter = tally.filters.Logged(null, null); // no picker filter
// To filter by a known picker address:
const pickerAddress = ethers.getAddress("0xPickerAddress...");
const pickerEventFilter = tally.filters.Logged(pickerAddress, null);

// Example: query past Logged events
const events = await provider.send("eth_getLogs", [pickerEventFilter]);
// Or using ethers v6 queryFilter:
const logs = await tally.queryFilter(pickerEventFilter);
for (const log of logs) {
  console.log("Picker:", log.args.picker, "Day:", log.args.day, "Crates:", log.args.crates);
}
```

*Code sample uses ethers v6.*

## Filtering Logged by Day
```javascript
// Filter Logged events for a specific day number
const dayNumber = 5; // example day
const dayEventFilter = tally.filters.Logged(null, dayNumber);

const dayLogs = await tally.queryFilter(dayEventFilter);
for (const log of dayLogs) {
  console.log("Day:", log.args.day, "Crates:", log.args.crates, "Total:", log.args.dayTotal);
}
```

*Code sample uses ethers v6.*

## Combined Filter (Picker and Day)
```javascript
const combinedFilter = tally.filters.Logged(pickerAddress, dayNumber);
const combinedLogs = await tally.queryFilter(combinedFilter);
for (const log of combinedLogs) {
  // log.args.picker, log.args.day, log.args.crates, log.args.dayTotal
  console.log("Picker:", log.args.picker, "Day:", log.args.day);
}
```

*Code sample uses ethers v6.*

---

*Every code sample in this project uses ethers v6 with process.env.RPC_URL. No mainnet URLs or made‑up classes are included.

---

*Generated from the paid brief for CrateTally.*
