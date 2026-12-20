// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract SlipRegistry {
    address public immutable dockMaster;

    uint256 public totalSlips;

    struct Slip {
        bool exists;
        uint16 maxLengthCm;
        address occupant;
        uint16 boatLengthCm;
    }

    mapping(uint8 => Slip) public slips;

    error NotDockMaster();
    error BadSlip();
    error BadLength();
    error SlipExists();
    error NoSuchSlip();
    error SlipOccupied();
    error BoatTooLong();
    error NotOccupant();
    error SlipEmpty();

    event SlipCreated(uint8 indexed slipId, uint16 maxLengthCm);
    event Docked(uint8 indexed slipId, address indexed skipper, uint16 boatLengthCm);
    event Departed(uint8 indexed slipId, address indexed by);

    constructor() {
        dockMaster = msg.sender;
    }

    function createSlip(uint8 slipId, uint16 maxLengthCm) external {
        if (msg.sender != dockMaster) revert NotDockMaster();
        if (slipId == 0 || slipId > 24) revert BadSlip();
        if (maxLengthCm < 250 || maxLengthCm > 1200) revert BadLength();
        if (slips[slipId].exists) revert SlipExists();

        slips[slipId] = Slip({
            exists: true,
            maxLengthCm: maxLengthCm,
            occupant: address(0),
            boatLengthCm: 0
        });
        totalSlips += 1;
        emit SlipCreated(slipId, maxLengthCm);
    }

    function dock(uint8 slipId, uint16 boatLengthCm) external {
        Slip storage s = slips[slipId];
        if (!s.exists) revert NoSuchSlip();
        if (s.occupant != address(0)) revert SlipOccupied();
        if (boatLengthCm == 0 || boatLengthCm > s.maxLengthCm) revert BoatTooLong();

        s.occupant = msg.sender;
        s.boatLengthCm = boatLengthCm;
        emit Docked(slipId, msg.sender, boatLengthCm);
    }

    function depart(uint8 slipId) external {
        Slip storage s = slips[slipId];
        if (!s.exists) revert NoSuchSlip();
        if (s.occupant == address(0)) revert SlipEmpty();
        if (msg.sender != s.occupant && msg.sender != dockMaster) revert NotOccupant();

        s.occupant = address(0);
        s.boatLengthCm = 0;
        emit Departed(slipId, msg.sender);
    }

    function slipOf(uint8 slipId) external view returns (bool exists, uint16 maxLengthCm, address occupant, uint16 boatLengthCm) {
        Slip storage s = slips[slipId];
        return (s.exists, s.maxLengthCm, s.occupant, s.boatLengthCm);
    }

    function freeSlipCount() external view returns (uint256 count) {
        count = totalSlips;
        for (uint8 i = 1; i <= 24; i++) {
            if (slips[i].exists && slips[i].occupant != address(0)) {
                count -= 1;
            }
        }
    }
}
