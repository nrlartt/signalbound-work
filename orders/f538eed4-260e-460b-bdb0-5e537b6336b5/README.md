# CalibrationBook

CalibrationBook records reference checks for weather-station instruments. It uses Solidity 0.8.24 and has no production dependencies. The contract handles no ETH or tokens.

## Inspector and instruments

The deploying address becomes the permanent inspector. Only the inspector can register instruments, record calibrations, or retire instruments. Anyone can read registered records.

| Kind | Instrument |
| --- | --- |
| 0 | Thermometer |
| 1 | Barometer |
| 2 | Rain gauge |
| 3 | Anemometer |

Registration initializes the offset, timestamp, and check count to zero. Retirement is permanent, preserves the existing record, and prevents tag reuse and further calibration. Repeated retirement reverts with `Retired`. Reading an unregistered tag reverts with `UnknownInstrument`.

## Tag encoding

A tag occupies exactly eight bytes. Its meaningful prefix contains two through eight uppercase ASCII letters (`A` through `Z`) or digits (`0` through `9`). The prefix starts at the leftmost byte. Every unused byte on the right must be zero.

For example, `TH01` has four ASCII bytes `54 48 30 31` followed by four zero bytes. Its Solidity representation is `bytes8(0x5448303100000000)`, equivalent to `bytes8("TH01")`.

Lowercase letters, punctuation, leading zero bytes, embedded padding gaps, and prefixes shorter than two characters are invalid. The ASCII digit `0` is byte `0x30`, distinct from the padding byte `0x00`.

## Calibration and sign convention

Readings and offsets use tenths of the instrument's measurement unit. The stored offset equals the instrument reading minus the reference reading. Each successful calibration replaces the previous offset, records the current block timestamp, and increments the check count.

`corrected(tag, rawTenths)` computes `rawTenths - lastOffset`.

For example, an instrument indicating 23.7 when the reference indicates 23.2 has an offset of `+5` tenths. A raw reading of `237` becomes `232`. A negative offset increases the corrected reading.

Offsets from `-500` through `500` are accepted, including both endpoints. Before the first calibration, the zero offset leaves readings unchanged. The correction result uses `int256` so that subtraction remains representable even at the limits of an `int32` raw reading.

## Calibration age

`isDue(tag, maxAge)` returns true when the check count is zero or when the latest check timestamp plus `maxAge` seconds is strictly earlier than the current block timestamp. At the exact deadline the instrument is still within its permitted age. Both operands are widened before addition.

Retired instruments retain their readable calibration data. Their due status follows the same age calculation.

## Events

| Event | Recorded operation |
| --- | --- |
| `Registered(bytes8 indexed tag, uint8 kind)` | Instrument registration |
| `Calibrated(bytes8 indexed tag, int16 offsetTenths)` | Successful reference check |
| `RetiredInstrument(bytes8 indexed tag)` | Permanent retirement |

## Foundry

The project targets Solidity 0.8.24. The test suite uses the vendored `forge-std` dependency exclusively under `test/`.

Run `forge build` to compile the assembled project and `forge test` to execute its tests.
