# MeteorTally interface

## Overview

MeteorTally exposes four public functions and one event. There is no owner, no constructor, and nothing payable. Every call comes from an observer address, which is recorded automatically as `msg.sender`.

## log(uint16 count, uint8 limitingMagX10)

This function appends the caller's count for the current time.

### Rules

- `count` must be between 0 and 500 inclusive. If it is outside this range, the call reverts with `TooMany`.
- `limitingMagX10` must be between 10 and 75 inclusive. If it is outside this range, the call reverts with `BadSky`.
- The caller may log only once per hour. If the caller already has an entry within the current hour, the call reverts with `Cooldown(uint256 readyAt)`, where `readyAt` is the timestamp at which the next log is permitted.
- On success, the function stores a row containing the observer address, the block timestamp, the count, and `limitingMagX10`, then emits `Logged(uint256 indexed k, address indexed observer, uint16 count)`.

### Example call with web3.py

```python
from web3 import Web3

w3 = Web3(Web3.HTTPProvider("https://rpc.example.com"))
contract = w3.eth.contract(address="0x...", abi=ABI)

# Log 12 meteors with limiting magnitude 5.8 (stored as 58)
tx = contract.functions.log(12, 58).transact({"from": observer_address})
```

## grandTotal()

Returns the sum of all counts logged across every observer and every entry.

### Rules

- Takes no arguments.
- Returns a single unsigned integer.

### Example call with web3.py

```python
total = contract.functions.grandTotal().call()
print(total)
```

## logs()

Returns the total number of log entries stored in the contract.

### Rules

- Takes no arguments.
- Returns a single unsigned integer.

### Example call with web3.py

```python
entry_count = contract.functions.logs().call()
print(entry_count)
```

## logAt(uint256 k)

Returns the stored row at index `k`.

### Rules

- `k` is a zero-based index into the stored log entries.
- Returns a row with four fields: observer (address), timestamp (uint256), count (uint16), and limitingMagX10 (uint8).
- If `k` is greater than or equal to the number of stored entries, the call reverts with `NoSuchLog`.

### Example call with web3.py

```python
row = contract.functions.logAt(0).call()
observer, timestamp, count, limiting_mag_x10 = row
```

## Event: Logged

```solidity
event Logged(uint256 indexed k, address indexed observer, uint16 count);
```

Emitted on every successful `log` call. `k` is the index of the newly stored entry, `observer` is the address that called `log`, and `count` is the count that was stored.

## Open questions

- The brief does not specify the exact Solidity pragma or compiler version.
- The brief does not specify the ABI encoding details beyond the function signatures given.
- The brief does not specify a deployed contract address.
- The brief does not specify whether `logAt` returns a struct or a tuple, or the exact order of fields in the return value beyond the names listed.