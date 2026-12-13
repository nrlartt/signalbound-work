// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title CodeBook
/// @notice A permanent registry of five-letter telegraph codes.
/// @dev The deployer is the sole compiler. Retired definitions remain in history.
contract CodeBook {
    /// @notice The caller is not the compiler.
    error NotCompiler();

    /// @notice A code contains a byte outside uppercase ASCII A through Z.
    error BadCode();

    /// @notice The phrase is empty or exceeds 64 bytes.
    error BadPhrase();

    /// @notice A live or retired definition already reserves this code.
    error Taken();

    /// @notice The specified code has never been defined.
    /// @param code The missing code.
    error UnknownCode(bytes5 code);

    /// @notice The code has already been retired.
    error AlreadyRetired();

    /// @notice Expansion encountered a retired code.
    /// @param code The retired code.
    error Retired(bytes5 code);

    /// @notice Emitted when the compiler creates a definition.
    /// @param code The newly reserved five-letter code.
    /// @param phrase The original phrase associated with the code.
    event Defined(bytes5 indexed code, string phrase);

    /// @notice Emitted when the compiler permanently retires a code.
    /// @param code The code that became unusable.
    event RetiredCode(bytes5 indexed code);

    struct Entry {
        string phrase;
        uint64 definedAt;
        bool retired;
        bool exists;
    }

    bytes4 private constant DEFINE_SELECTOR = bytes4(keccak256("define(bytes5,string)"));

    /// @notice The deploying account, permanently authorized to manage definitions.
    address public immutable compiler;

    /// @notice The number of currently usable codes.
    uint256 public liveCount;

    mapping(bytes5 => Entry) private _entries;
    bytes5[] private _definitionOrder;

    /// @notice Restricts changes to the original compiler.
    modifier onlyCompiler() {
        if (msg.sender != compiler) revert NotCompiler();
        _;
    }

    /// @notice Assigns permanent compiler authority to the deployer.
    constructor() {
        compiler = msg.sender;
    }

    /// @notice Dispatches the exact define(bytes5,string) ABI entry point.
    /// @dev Solidity 0.8.24 reserves the word define. The fallback accepts only
    ///      its canonical selector and standard ABI-encoded arguments.
    fallback() external {
        if (msg.sig != DEFINE_SELECTOR) revert();
        if (msg.sender != compiler) revert NotCompiler();
        (bytes5 code, string memory phrase) = abi.decode(msg.data[4:], (bytes5, string));
        _define(code, phrase);
    }

    /// @notice Permanently reserves a code using a Solidity-compatible function name.
    /// @dev Shares validation and accounting with the define(bytes5,string) selector.
    /// @param code Five uppercase ASCII letters.
    /// @param phrase The phrase, containing between 1 and 64 bytes inclusive.
    function defineCode(bytes5 code, string calldata phrase) external onlyCompiler {
        _define(code, phrase);
    }

    /// @dev Validates and records a definition after compiler authorization.
    function _define(bytes5 code, string memory phrase) private {
        for (uint256 i; i < 5; ++i) {
            bytes1 letter = code[i];
            if (letter < 0x41 || letter > 0x5A) revert BadCode();
        }

        uint256 length = bytes(phrase).length;
        if (length == 0 || length > 64) revert BadPhrase();
        if (_entries[code].exists) revert Taken();

        _entries[code] = Entry({
            phrase: phrase,
            definedAt: uint64(block.timestamp),
            retired: false,
            exists: true
        });
        _definitionOrder.push(code);
        ++liveCount;
        emit Defined(code, phrase);
    }

    /// @notice Permanently removes a defined code from active use.
    /// @dev Preserves the original phrase, definition timestamp and history position.
    /// @param code The live code to retire.
    function retire(bytes5 code) external onlyCompiler {
        Entry storage entry = _entries[code];
        if (!entry.exists) revert UnknownCode(code);
        if (entry.retired) revert AlreadyRetired();

        entry.retired = true;
        --liveCount;
        emit RetiredCode(code);
    }

    /// @notice Expands codes in input order, separating phrases with one ASCII space.
    /// @dev Reverts at the first unknown or retired code. Repeated live codes are allowed.
    /// @param codes The ordered sequence of telegraph codes.
    /// @return The expanded message, or an empty string for an empty sequence.
    function expand(bytes5[] calldata codes) external view returns (string memory) {
        uint256 count = codes.length;
        if (count == 0) return "";

        bytes[] memory phrases = new bytes[](count);
        uint256 outputLength = count - 1;

        // Validate in order and calculate the exact output size.
        for (uint256 i; i < count; ++i) {
            bytes5 code = codes[i];
            Entry storage entry = _entries[code];
            if (!entry.exists) revert UnknownCode(code);
            if (entry.retired) revert Retired(code);

            bytes memory phraseBytes = bytes(entry.phrase);
            phrases[i] = phraseBytes;
            outputLength += phraseBytes.length;
        }

        bytes memory output = new bytes(outputLength);
        uint256 cursor;
        for (uint256 i; i < count; ++i) {
            if (i != 0) {
                output[cursor] = 0x20;
                ++cursor;
            }

            bytes memory phraseBytes = phrases[i];
            for (uint256 j; j < phraseBytes.length; ++j) {
                output[cursor] = phraseBytes[j];
                ++cursor;
            }
        }
        return string(output);
    }

    /// @notice Reads the original definition and current retirement status of a code.
    /// @dev An undefined code returns an empty phrase, false and zero.
    /// @param code The code to inspect.
    /// @return phrase The original phrase, retained after retirement.
    /// @return retired Whether the compiler has retired the code.
    /// @return definedAt The block timestamp at which the code was defined.
    function phraseOf(bytes5 code)
        external
        view
        returns (string memory phrase, bool retired, uint64 definedAt)
    {
        Entry storage entry = _entries[code];
        return (entry.phrase, entry.retired, entry.definedAt);
    }

    /// @notice Lists all codes defined at or after an inclusive timestamp.
    /// @dev Includes retired codes and preserves insertion order for equal timestamps.
    /// @param t The earliest definition timestamp to include.
    /// @return codes Matching codes in their original definition order.
    function codesSince(uint64 t) external view returns (bytes5[] memory codes) {
        uint256 length = _definitionOrder.length;
        uint256 low;
        uint256 high = length;

        // Block timestamps are nondecreasing. Find the first qualifying definition.
        while (low < high) {
            uint256 middle = low + (high - low) / 2;
            if (_entries[_definitionOrder[middle]].definedAt < t) {
                low = middle + 1;
            } else {
                high = middle;
            }
        }

        uint256 count = length - low;
        codes = new bytes5[](count);
        for (uint256 i; i < count; ++i) {
            codes[i] = _definitionOrder[low + i];
        }
    }
}
