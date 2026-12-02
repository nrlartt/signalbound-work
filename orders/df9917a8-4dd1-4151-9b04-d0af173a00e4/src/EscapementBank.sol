// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title EscapementBank
 * @dev A broadcast escrow registry where makers register escapements so a later
 * movement can cite the type it uses. No owner, no payable functions, no
 * constructor arguments.
 */
contract EscapementBank {
    // Kinds
    uint8 internal constant KIND_ANCHOR = 1;
    uint8 internal constant KIND_DEADBEAT = 2;
    uint8 internal constant KIND_CYLINDER = 3;
    uint8 internal constant KIND_DETENT = 4;

    // Teeth bounds
    uint16 internal constant TEETH_MIN = 5;
    uint16 internal constant TEETH_MAX = 200;

    struct Deposit {
        address depositor;
        uint256 time;
        bytes32 typeHash;
        uint8 kind;
        uint16 teeth;
        uint256 citations;
    }

    mapping(uint256 => Deposit) internal deposits;
    mapping(bytes32 => bool) internal typeHashFiled;
    mapping(uint256 => uint256) internal citationCount;

    uint256 internal depositCount;

    /**
     * @dev Emitted when a new escapement is registered.
     * @param n The deposit id.
     * @param typeHash The type hash of the escapement.
     * @param depositor The address that registered the escapement.
     */
    event Deposited(uint256 indexed n, bytes32 indexed typeHash, address depositor);

    /**
     * @dev Emitted when a deposit is cited.
     * @param n The deposit id that was cited.
     * @param citer The address that cited the deposit.
     */
    event Cited(uint256 indexed n, address citer);

    /**
     * @dev BadKind kind is not 1, 2, 3, or 4.
     * @param kind The invalid kind.
     */
    error BadKind(uint8 kind);

    /**
     * @dev BadTeeth teeth is outside the range 5..200.
     * @param teeth The invalid teeth count.
     */
    error BadTeeth(uint16 teeth);

    /**
     * @dev NoType typeHash is zero.
     */
    error NoType();

    /**
     * @dev AlreadyFiled the typeHash has already been filed.
     * @param typeHash The already filed type hash.
     */
    error AlreadyFiled(bytes32 typeHash);

    /**
     * @dev UnknownDeposit the deposit id does not exist.
     * @param n The unknown deposit id.
     */
    error UnknownDeposit(uint256 n);

    /**
     * @dev Registers a new escapement deposit.
     * @param typeHash The type hash of the escapement (must be non-zero and not already filed).
     * @param kind The escapement kind: 1 anchor, 2 deadbeat, 3 cylinder, 4 detent.
     * @param teeth The number of teeth (must be between 5 and 200 inclusive).
     * @return n The assigned deposit id, starting at 1.
     */
    function deposit(bytes32 typeHash, uint8 kind, uint16 teeth) public returns (uint256 n) {
        if (typeHash == bytes32(0)) {
            revert NoType();
        }
        if (typeHashFiled[typeHash]) {
            revert AlreadyFiled(typeHash);
        }
        if (kind != KIND_ANCHOR && kind != KIND_DEADBEAT && kind != KIND_CYLINDER && kind != KIND_DETENT) {
            revert BadKind(kind);
        }
        if (teeth < TEETH_MIN || teeth > TEETH_MAX) {
            revert BadTeeth(teeth);
        }

        depositCount += 1;
        n = depositCount;

        typeHashFiled[typeHash] = true;

        deposits[n] = Deposit({
            depositor: msg.sender,
            time: block.timestamp,
            typeHash: typeHash,
            kind: kind,
            teeth: teeth,
            citations: 0
        });

        emit Deposited(n, typeHash, msg.sender);
    }

    /**
     * @dev Increments the citation counter for a deposit and emits Cited.
     * @param n The deposit id to cite.
     */
    function cite(uint256 n) public {
        if (n == 0 || n > depositCount) {
            revert UnknownDeposit(n);
        }
        citationCount[n] += 1;
        deposits[n].citations += 1;
        emit Cited(n, msg.sender);
    }

    /**
     * @dev Returns the stored record for a deposit.
     * @param n The deposit id.
     * @return depositor The address that registered the escapement.
     * @return time The block timestamp when the deposit was made.
     * @return typeHash The type hash of the escapement.
     * @return kind The escapement kind.
     * @return teeth The number of teeth.
     * @return citations The number of times the deposit has been cited.
     */
    function record(uint256 n) public view returns (address depositor, uint256 time, bytes32 typeHash, uint8 kind, uint16 teeth, uint256 citations) {
        if (n == 0 || n > depositCount) {
            revert UnknownDeposit(n);
        }
        Deposit storage d = deposits[n];
        return (d.depositor, d.time, d.typeHash, d.kind, d.teeth, d.citations);
    }

    /**
     * @dev Returns the total number of deposits registered.
     * @return The deposit count.
     */
    function count() public view returns (uint256) {
        return depositCount;
    }
}
