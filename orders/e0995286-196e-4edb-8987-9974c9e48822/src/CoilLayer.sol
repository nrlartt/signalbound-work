// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;



/**
 * @title CoilLayer
 * @notice StrandBank coil registry on Ethereum Sepolia. Files coils with lay, fathoms,
 * and a hash; notes can be attached to filed coils. No owner, no payable functions,
 * no constructor arguments.
 */
contract CoilLayer {
    enum Lay { HAWSER, SHROUD, CABLE, YARN }

    struct Coil {
        address filer;
        uint256 time;
        bytes32 coilHash;
        uint8 lay;
        uint16 fathoms;
        uint256 notes;
    }

    error BadLay();
    error BadLength();
    error EmptyHash();
    error AlreadyFiled();
    error UnknownCoil();

    event Filed(uint256 indexed n, bytes32 indexed coilHash, address filer);
    event Noted(uint256 indexed n, address noter);

    uint256 public coilCount;
    mapping(uint256 => Coil) public coils;
    mapping(bytes32 => uint256) public coilIdByHash;
    uint256 public noteCount;

    /**
     * @dev Files a coil. Identifiers begin at 1.
     * @param coilHash The hash of the coil, must be non-zero.
     * @param lay 1 hawser, 2 shroud, 3 cable, or 4 yarn.
     * @param fathoms Length in fathoms, from 3 to 180 inclusive.
     */
    function file(bytes32 coilHash, uint8 lay, uint16 fathoms) external {
        if (coilHash == bytes32(0)) {
            revert EmptyHash();
        }
        if (lay < 1 || lay > 4) {
            revert BadLay();
        }
        if (fathoms < 3 || fathoms > 180) {
            revert BadLength();
        }
        if (coilIdByHash[coilHash] != 0) {
            revert AlreadyFiled();
        }

        coilCount += 1;
        uint256 n = coilCount;
        coils[n] = Coil({
            filer: msg.sender,
            time: block.timestamp,
            coilHash: coilHash,
            lay: lay,
            fathoms: fathoms,
            notes: 0
        });
        coilIdByHash[coilHash] = n;

        emit Filed(n, coilHash, msg.sender);
    }

    /**
     * @dev Attaches a note to an existing coil.
     * @param n The coil identifier.
     */
    function note(uint256 n) external {
        if (n == 0 || n > coilCount || coils[n].coilHash == bytes32(0)) {
            revert UnknownCoil();
        }
        coils[n].notes += 1;
        noteCount += 1;
        emit Noted(n, msg.sender);
    }

    /**
     * @dev Returns the stored entry for a coil.
     * @return filer The address that filed the coil.
     * @return time The block timestamp when filed.
     * @return coilHash The coil hash.
     * @return lay The lay type (1 hawser, 2 shroud, 3 cable, 4 yarn).
     * @return fathoms The length in fathoms.
     * @return notes The number of notes attached.
     */
    function entry(uint256 n) external view returns (
        address filer,
        uint256 time,
        bytes32 coilHash,
        uint8 lay,
        uint16 fathoms,
        uint256 notes
    ) {
        if (n == 0 || n > coilCount || coils[n].coilHash == bytes32(0)) {
            revert UnknownCoil();
        }
        Coil storage c = coils[n];
        return (c.filer, c.time, c.coilHash, c.lay, c.fathoms, c.notes);
    }

    /**
     * @dev Returns the total number of notes across all coils.
     */
    function total() external view returns (uint256) {
        return noteCount;
    }
}