// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;



/**
 * @title ThreadLot
 * @dev Binders register lots of linen thread so a book can later cite the thread it was sewn with.
 */
contract ThreadLot {
    uint256 private _lotCount;

    struct Lot {
        address registrant;
        uint256 registeredAt;
        bytes6 colourHex;
        uint16 metres;
        uint8 ply;
        bool retired;
    }

    mapping(uint256 => Lot) private _lots;

    /**
     * @dev Emitted when a lot of thread is registered.
     * @param lot The lot number.
     * @param registrant The address that registered the lot.
     * @param colourHex The colour hex of the thread.
     */
    event LotRegistered(uint256 indexed lot, address indexed registrant, bytes6 colourHex);

    /**
     * @dev Emitted when a lot is retired.
     * @param lot The lot number.
     */
    event LotRetired(uint256 indexed lot);

    /**
     * @dev Reverted when metres are outside the allowed range 1..2000.
     * @param metres The invalid metres value.
     */
    error BadLength(uint256 metres);

    /**
     * @dev Reverted when ply is outside the allowed range 2..12.
     * @param ply The invalid ply value.
     */
    error BadPly(uint8 ply);

    /**
     * @dev Reverted when colourHex is zero.
     */
    error NoColour();

    /**
     * @dev Reverted when the caller is not the registrant of the lot.
     * @param lot The lot number.
     * @param caller The caller address.
     * @param registrant The registrant address.
     */
    error NotRegistrant(uint256 lot, address caller, address registrant);

    /**
     * @dev Reverted when a lot has already been retired.
     * @param lot The lot number.
     */
    error AlreadyRetired(uint256 lot);

    /**
     * @dev Reverted when a lot does not exist.
     * @param lot The lot number.
     */
    error UnknownLot(uint256 lot);

    /**
     * @dev Registers a lot of thread.
     * @param colourHex The colour hex of the thread (must not be zero).
     * @param metres The length in metres (1..2000).
     * @param ply The ply of the thread (2..12).
     * @return lot The assigned lot number, starting at 1.
     */
    function register(bytes6 colourHex, uint16 metres, uint8 ply) external returns (uint256 lot) {
        if (colourHex == 0) {
            revert NoColour();
        }
        if (metres < 1 || metres > 2000) {
            revert BadLength(metres);
        }
        if (ply < 2 || ply > 12) {
            revert BadPly(ply);
        }

        lot = _lotCount + 1;
        _lotCount = lot;

        _lots[lot] = Lot({
            registrant: msg.sender,
            registeredAt: block.timestamp,
            colourHex: colourHex,
            metres: metres,
            ply: ply,
            retired: false
        });

        emit LotRegistered(lot, msg.sender, colourHex);
    }

    /**
     * @dev Retires a lot. Only the registrant may retire, and only once.
     * @param lot The lot number to retire.
     */
    function retire(uint256 lot) external {
        Lot storage l = _lots[lot];
        if (l.registrant == address(0)) {
            revert UnknownLot(lot);
        }
        if (msg.sender != l.registrant) {
            revert NotRegistrant(lot, msg.sender, l.registrant);
        }
        if (l.retired) {
            revert AlreadyRetired(lot);
        }

        l.retired = true;
        emit LotRetired(lot);
    }

    /**
     * @dev Returns full information about a lot.
     * @param lot The lot number.
     * @return registrant The registrant address.
     * @return registeredAt The registration timestamp.
     * @return colourHex The colour hex.
     * @return metres The length in metres.
     * @return ply The ply.
     * @return retired Whether the lot has been retired.
     */
    function lotInfo(uint256 lot) external view returns (address registrant, uint256 registeredAt, bytes6 colourHex, uint16 metres, uint8 ply, bool retired) {
        Lot storage l = _lots[lot];
        if (l.registrant == address(0)) {
            revert UnknownLot(lot);
        }
        return (l.registrant, l.registeredAt, l.colourHex, l.metres, l.ply, l.retired);
    }

    /**
     * @dev Returns the total number of lots registered.
     * @return count The lot count.
     */
    function lotCount() external view returns (uint256 count) {
        return _lotCount;
    }
}