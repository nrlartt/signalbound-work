# Observer guide

## What limiting magnitude means

The limiting magnitude is the faintest star an observer can see in the night sky. A higher number means darker skies and the ability to see fainter objects. For example, a limiting magnitude of 5.8 means the observer can see stars down to magnitude 5.8 under their local conditions.

## Why it is stored times ten

Solidity does not have a built-in decimal type. To store a value like 5.8 precisely, the contract stores it multiplied by ten as an integer. So 5.8 becomes 58, 6.3 becomes 63, and 4.1 becomes 41. When reading the value back, divide by ten to recover the original magnitude.

## Allowed values

The contract accepts `limitingMagX10` from 10 to 75 inclusive. That corresponds to limiting magnitudes from 1.0 to 7.5. Any value outside that range causes the `BadSky` error.

## Worked example for 5.8

An observer measures a limiting magnitude of 5.8.

1. Multiply by ten: 5.8 × 10 = 58.
2. Check the range: 58 is between 10 and 75 inclusive, so it is valid.
3. Call `log` with `count` set to the number of meteors seen and `limitingMagX10` set to 58.
4. When reading the value back from `logAt`, divide by ten: 58 ÷ 10 = 5.8.

### Example call with web3.py

```python
from web3 import Web3

w3 = Web3(Web3.HTTPProvider("https://rpc.example.com"))
contract = w3.eth.contract(address="0x...", abi=ABI)

limiting_magnitude = 5.8
limiting_mag_x10 = int(limiting_magnitude * 10)  # 58
count = 12

tx = contract.functions.log(count, limiting_mag_x10).transact({"from": observer_address})
```

### Reading it back

```python
row = contract.functions.logAt(0).call()
observer, timestamp, count, limiting_mag_x10 = row
limiting_magnitude = limiting_mag_x10 / 10  # 5.8
```

## Open questions

- The brief does not specify how to convert a floating-point magnitude to an integer without rounding errors (for example, whether 5.85 should become 58 or 59).
- The brief does not specify a deployed contract address or RPC endpoint for observers to use.
- The brief does not specify whether observers need to register before calling `log`.