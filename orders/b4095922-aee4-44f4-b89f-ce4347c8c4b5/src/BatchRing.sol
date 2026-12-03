// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title BatchRing
 * @dev Fixed-size ring buffer that remembers the last few dye batches.
 *
 * Slot index arithmetic:
 *   - The ring has `size` slots indexed 0 .. size-1.
 *   - `head` points at the slot that will receive the next push.
 *   - On each push, batchHash is written to slots[head], then head advances:
 *       head = (head + 1) % size
 *   - The newest entry is always at slots[(head - 1 + size) % size] when count > 0.
 *   - `at(age)` reads slots[(head - 1 - age + size) % size], so age 0 is newest,
 *     age 1 is the previous entry, and so on back to age count-1.
 *
 * Wrap-around behavior:
 *   - Until the ring fills, count grows by one per push and head walks forward.
 *   - Once full, each new push overwrites the oldest entry (the slot head is
 *     about to write into), count stays at size, and head keeps wrapping.
 *   - At exactly size+1 pushes, the very first entry (slot 0) has been
 *     overwritten; the retained entries are pushes 2 .. size+1, and oldest()
 *     returns push 2.
 */
contract BatchRing {
    uint256 public immutable size;
    uint256 public _count;
    uint256 public _totalPushed;
    uint256 public _head;
    uint256 public _seq;

    bytes32[] public slots;

    error BadSize(uint8 size);
    error ZeroHash();
    error Empty();
    error OutOfRange(uint256 age, uint256 count);

    event Pushed(uint256 indexed seq, bytes32 batchHash, address by);

    constructor(uint8 _size) {
        if (_size < 2 || _size > 32) {
            revert BadSize(_size);
        }
        size = uint256(_size);
        slots = new bytes32[](size);
    }

    /**
     * @dev Stores batchHash in the next ring slot, overwriting the oldest entry
     * once full. Emits Pushed with a running sequence counter starting at 1.
     */
    function push(bytes32 batchHash) external {
        if (batchHash == bytes32(0)) {
            revert ZeroHash();
        }

        _seq += 1;
        _totalPushed += 1;

        slots[_head] = batchHash;
        _head = (_head + 1) % size;

        if (_count < size) {
            _count += 1;
        }

        emit Pushed(_seq, batchHash, msg.sender);
    }

    /** @dev Returns the number of entries currently stored (at most size). */
    function count() public view returns (uint256) {
        return _count;
    }

    /** @dev Returns the total number of pushes ever performed. */
    function totalPushed() public view returns (uint256) {
        return _totalPushed;
    }

    /**
     * @dev Returns the entry `age` steps back from the newest (age 0 = newest).
     * Reverts OutOfRange if age >= count.
     */
    function at(uint256 age) public view returns (bytes32) {
        if (age >= _count) {
            revert OutOfRange(age, _count);
        }
        uint256 index = (_head + size - 1 - age) % size;
        return slots[index];
    }

    /** @dev Returns the newest entry. Reverts Empty if nothing is stored. */
    function newest() public view returns (bytes32) {
        if (_count == 0) {
            revert Empty();
        }
        return slots[(_head + size - 1) % size];
    }

    /** @dev Returns the oldest entry. Reverts Empty if nothing is stored. */
    function oldest() public view returns (bytes32) {
        if (_count == 0) {
            revert Empty();
        }
        return slots[_head % size];
    }

    /** @dev Returns true if batchHash is among the currently retained entries. */
    function contains(bytes32 batchHash) public view returns (bool) {
        for (uint256 i = 0; i < _count; i++) {
            if (slots[(_head + size - 1 - i) % size] == batchHash) {
                return true;
            }
        }
        return false;
    }
}
