# CodeBook

CodeBook is a Solidity 0.8.24 registry for five-letter telegraph codes. A compiler assigns phrases to codes, and anyone can expand an ordered sequence of codes into a message. The production contract has no dependencies, ETH accounting or token operations.

## Code format

Each code is a `bytes5` value containing exactly five uppercase ASCII letters from `A` through `Z`. For example, `ARRIV` and `NORTH` are valid. Lowercase letters, digits, punctuation and zero padding are rejected.

A phrase must contain between 1 and 64 bytes inclusive. The limit applies to encoded bytes, so a multibyte character can consume more than one byte. The contract preserves the supplied phrase exactly, including its whitespace.

## Compiler and lifecycle

The deploying address becomes the permanent `compiler`. Only that address can create or retire definitions. All read operations are public.

1. `define(bytes5 code, string phrase)` records a new phrase and its block timestamp, increments `liveCount` and emits `Defined`.
2. `retire(bytes5 code)` permanently disables expansion of the code, decrements `liveCount` and emits `RetiredCode`.
3. Both live and retired codes remain reserved forever. Retirement preserves the original phrase, timestamp and position in the definition history.

## Solidity keyword compatibility

Solidity 0.8.24 reserves `define` as a keyword. A literal Solidity declaration named `define` produces parser error 2314. The contract therefore implements the exact `define(bytes5,string)` ABI selector through its nonpayable fallback. It decodes standard ABI arguments, checks the compiler and executes the same definition logic as `defineCode(bytes5,string)`.

The requested selector accepts a standard ABI call and returns no data on success. Solidity callers can use the typed `book.defineCode(code, phrase)` method. Clients that need the original name can append the following entry to the compiler-generated ABI.

    {"type":"function","name":"define","stateMutability":"nonpayable","inputs":[{"name":"code","type":"bytes5"},{"name":"phrase","type":"string"}],"outputs":[]}

The compiler-generated ABI cannot automatically list a reserved function name implemented through fallback dispatch. The tests exercise the original selector directly, including authorization, input validation, events and duplicate rejection.

Unknown selectors, malformed definition calls and ordinary ETH transfers revert.

## Worked expansion

Suppose the compiler creates these definitions.

| Code | Phrase |
| --- | --- |
| `ARRIV` | `The train arrives` |
| `NORTH` | `at the north station` |
| `NOONS` | `at noon` |

The compiler can establish the entries with these Solidity calls, where `book` is a CodeBook instance.

    book.defineCode(bytes5("ARRIV"), "The train arrives");
    book.defineCode(bytes5("NORTH"), "at the north station");
    book.defineCode(bytes5("NOONS"), "at noon");

Any caller can then expand the message.

    bytes5[] memory message = new bytes5[](3);
    message[0] = bytes5("ARRIV");
    message[1] = bytes5("NORTH");
    message[2] = bytes5("NOONS");
    string memory result = book.expand(message);

The returned string is `The train arrives at the north station at noon`.

Expansion inserts exactly one ASCII space between adjacent phrases. It accepts repeated live codes and returns an empty string for an empty array. An unknown or retired entry stops expansion at the first offending position.

## Read interface

| Function | Result |
| --- | --- |
| `compiler()` | The permanent compiler address |
| `liveCount()` | Number of currently usable codes |
| `phraseOf(bytes5)` | Original phrase, retirement flag and `uint64` definition timestamp |
| `expand(bytes5[])` | Joined phrases in input order |
| `codesSince(uint64 t)` | All codes defined at or after `t`, including retired codes, in definition order |

An unknown code queried through `phraseOf` returns `("", false, 0)`. A valid definition always has a nonempty phrase, even when its definition timestamp is zero.

`codesSince` uses an inclusive lower bound. It preserves the insertion order of definitions made at the same timestamp. A timestamp later than every definition returns an empty array. The implementation locates the first matching entry with binary search and copies the remaining codes in definition order.

## Custom errors

| Error | Condition |
| --- | --- |
| `NotCompiler()` | A different account attempts to create or retire a definition |
| `BadCode()` | A definition contains a byte outside uppercase ASCII A–Z |
| `BadPhrase()` | The phrase is empty or exceeds 64 bytes |
| `Taken()` | The code already has a live or retired definition |
| `UnknownCode(bytes5)` | Retirement or expansion encounters an undefined code |
| `AlreadyRetired()` | The compiler attempts to retire a retired code |
| `Retired(bytes5)` | Expansion encounters a retired code |

## Events

| Event | Meaning |
| --- | --- |
| `Defined(bytes5 indexed code, string phrase)` | A new definition was recorded |
| `RetiredCode(bytes5 indexed code)` | A definition was permanently retired |

## Build and tests

The project targets Solidity 0.8.24 with the optimizer enabled for 200 runs. It uses the supplied `forge-std` dependency exclusively inside the test directory.

Run `forge build` followed by `forge test` from the project root.

The suite includes all eleven required test names and additional tests for permanent retirement, duplicate reservations, exact error payloads, timestamp boundaries, history ordering, public reads, UTF-8 byte limits, ABI dispatch, unauthorized callers, malformed calldata, ETH rejection and fuzzed inputs.

Build and test execution require the worker's Foundry environment. No execution result is asserted in this source bundle.
