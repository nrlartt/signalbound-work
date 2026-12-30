// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title JacquardCardArchive
/// @notice Archives Jacquard loom patterns and their punched cards for a textile museum.
contract JacquardCardArchive {
    /// @notice Address of the archive curator.
    address public archiveCurator;

    /// @notice Pattern metadata.
    struct Pattern {
        bytes8 code;
        bytes title;
        uint16 hookCount;
        bool isSealed;
        uint256 cardCount;
        bool exists;
    }

    /// @notice Card data.
    struct Card {
        uint32 mask;
    }

    mapping(bytes8 => Pattern) private patterns;
    mapping(bytes8 => mapping(uint256 => Card)) private cards;
    bytes8[] private patternCodes;

    /// @notice Whether an address is authorised as a cataloguer.
    mapping(address => bool) public cataloguers;

    /// @notice Emitted when a pattern is registered.
    /// @param code The unique pattern code.
    /// @param title The pattern title.
    /// @param hookCount The number of hooks.
    event PatternRegistered(bytes8 indexed code, bytes title, uint16 hookCount);

    /// @notice Emitted when a card is added to a pattern.
    /// @param code The pattern code.
    /// @param position The 1-based card position.
    /// @param mask The 32-bit hook mask.
    event CardAdded(bytes8 indexed code, uint256 indexed position, uint32 mask);

    /// @notice Emitted when a pattern is sealed.
    /// @param code The pattern code.
    event PatternSealed(bytes8 indexed code);

    /// @notice Emitted when a cataloguer authorisation changes.
    /// @param cataloguer The cataloguer address.
    /// @param authorized Whether the address is authorised.
    event CataloguerSet(address indexed cataloguer, bool authorized);

    /// @notice Thrown when the caller is not the curator.
    error NotCurator();
    /// @notice Thrown when the caller is not authorised to add cards.
    error NotAuthorized();
    /// @notice Thrown when a pattern code is already registered.
    error DuplicateCode();
    /// @notice Thrown when a pattern code is zero.
    error InvalidCode();
    /// @notice Thrown when a title length is invalid.
    error InvalidTitle();
    /// @notice Thrown when a hook count is out of range.
    error InvalidHookCount();
    /// @notice Thrown when a pattern does not exist.
    error UnknownPattern();
    /// @notice Thrown when a pattern is sealed.
    error Sealed();
    /// @notice Thrown when a card position is invalid.
    error BadPosition();

    constructor() {
        archiveCurator = msg.sender;
    }

    modifier onlyCurator() {
        if (msg.sender != archiveCurator) revert NotCurator();
        _;
    }

    /// @notice Authorises or deauthorises a cataloguer.
    /// @param cataloguer The address to update.
    /// @param authorized True to authorise, false to remove authorisation.
    function setCataloguer(address cataloguer, bool authorized) external onlyCurator {
        cataloguers[cataloguer] = authorized;
        emit CataloguerSet(cataloguer, authorized);
    }

    /// @notice Registers a new pattern.
    /// @param code Unique 8-byte pattern code.
    /// @param title Pattern title (1 to 48 bytes).
    /// @param hookCount Number of hooks (100 to 1200).
    function registerPattern(bytes8 code, bytes calldata title, uint16 hookCount) external onlyCurator {
        if (code == bytes8(0)) revert InvalidCode();
        if (patterns[code].exists) revert DuplicateCode();
        if (title.length < 1 || title.length > 48) revert InvalidTitle();
        if (hookCount < 100 || hookCount > 1200) revert InvalidHookCount();

        patterns[code] = Pattern({
            code: code,
            title: title,
            hookCount: hookCount,
            isSealed: false,
            cardCount: 0,
            exists: true
        });
        patternCodes.push(code);
        emit PatternRegistered(code, title, hookCount);
    }

    /// @notice Adds a card to a registered pattern.
    /// @param code The pattern code.
    /// @param mask The 32-bit mask describing lifted hooks.
    function addCard(bytes8 code, uint32 mask) external {
        if (msg.sender != archiveCurator && !cataloguers[msg.sender]) revert NotAuthorized();
        Pattern storage p = patterns[code];
        if (!p.exists) revert UnknownPattern();
        if (p.isSealed) revert Sealed();

        uint256 position = p.cardCount + 1;
        cards[code][position] = Card({mask: mask});
        p.cardCount = position;
        emit CardAdded(code, position, mask);
    }

    /// @notice Seals a pattern so no more cards can be added.
    /// @param code The pattern code.
    function sealPattern(bytes8 code) external onlyCurator {
        Pattern storage p = patterns[code];
        if (!p.exists) revert UnknownPattern();
        p.isSealed = true;
        emit PatternSealed(code);
    }

    /// @notice Returns the number of registered patterns.
    /// @return The pattern count.
    function patternCount() external view returns (uint256) {
        return patternCodes.length;
    }

    /// @notice Returns a pattern by code.
    /// @param code The pattern code.
    /// @return codeOut The pattern code.
    /// @return title The pattern title.
    /// @return hookCount The hook count.
    /// @return isSealed Whether the pattern is sealed.
    /// @return cardCountOut The number of cards in the pattern.
    function getPattern(bytes8 code)
        external
        view
        returns (bytes8 codeOut, bytes memory title, uint16 hookCount, bool isSealed, uint256 cardCountOut)
    {
        Pattern storage p = patterns[code];
        if (!p.exists) revert UnknownPattern();
        return (p.code, p.title, p.hookCount, p.isSealed, p.cardCount);
    }

    /// @notice Returns the number of cards in a pattern.
    /// @param code The pattern code.
    /// @return The number of cards.
    function cardCount(bytes8 code) external view returns (uint256) {
        Pattern storage p = patterns[code];
        if (!p.exists) revert UnknownPattern();
        return p.cardCount;
    }

    /// @notice Returns a card mask by position.
    /// @param code The pattern code.
    /// @param position The 1-based card position.
    /// @return The 32-bit mask for the card.
    function getCard(bytes8 code, uint256 position) public view returns (uint32) {
        Pattern storage p = patterns[code];
        if (!p.exists) revert UnknownPattern();
        if (position < 1 || position > p.cardCount) revert BadPosition();
        return cards[code][position].mask;
    }

    /// @notice Returns the number of lifted hooks on a card.
    /// @param code The pattern code.
    /// @param position The 1-based card position.
    /// @return count The number of lifted hooks.
    function liftedHooks(bytes8 code, uint256 position) external view returns (uint256 count) {
        uint32 mask = getCard(code, position);
        for (uint256 i = 0; i < 32; i++) {
            if ((mask & (uint32(1) << uint32(i))) != 0) {
                count++;
            }
        }
    }
}
