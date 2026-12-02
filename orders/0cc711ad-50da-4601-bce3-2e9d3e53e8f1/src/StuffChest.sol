// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title StuffChest
 * @notice A chest that stores deposits keyed by lot hash on Ethereum Sepolia.
 * Each deposit records a fibre type, weight in decagrams, and a citation counter.
 */
contract StuffChest {
    // Fibre type constants
    uint8 public constant FIBRE_RAG = 1;
    uint8 public constant FIBRE_BAST = 2;
    uint8 public constant FIBRE_HEMP = 3;
    uint8 public constant FIBRE_COTTON = 4;

    // Custom errors
    error BadFibre(uint8 fibre);
    error BadWeight(uint16 weightDag);
    error NoLot();
    error AlreadyStored(bytes32 lotHash);
    error UnknownDeposit(uint256 n);

    // Events
    event Deposited(uint256 indexed n, bytes32 indexed lotHash, address depositor);
    event Cited(uint256 indexed n, address citer);

    // Storage
    uint256 public nextId;
    mapping(bytes32 => uint256) public lotToId;
    mapping(uint256 => address) public depositorOf;
    mapping(uint256 => uint256) public timeOf;
    mapping(uint256 => bytes32) public lotHashOf;
    mapping(uint256 => uint8) public fibreOf;
    mapping(uint256 => uint16) public weightDagOf;
    mapping(uint256 => uint256) public citationsOf;
    uint256 public countValue;

    /**
     * @dev Deposit a lot identified by lotHash with a fibre type and weight.
     * @param lotHash The hash identifying the lot (must be non-zero).
     * @param fibre The fibre type: 1 rag, 2 bast, 3 hemp, 4 cotton.
     * @param weightDag Weight in decagrams, must be in 10..8000.
     * @return n The deposit id, starting from 1.
     */
    function deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag) public returns (uint256 n) {
        if (lotHash == bytes32(0)) {
            revert NoLot();
        }
        if (fibre != FIBRE_RAG && fibre != FIBRE_BAST && fibre != FIBRE_HEMP && fibre != FIBRE_COTTON) {
            revert BadFibre(fibre);
        }
        if (weightDag < 10 || weightDag > 8000) {
            revert BadWeight(weightDag);
        }
        if (lotToId[lotHash] != 0) {
            revert AlreadyStored(lotHash);
        }

        n = ++nextId;
        lotToId[lotHash] = n;
        depositorOf[n] = msg.sender;
        timeOf[n] = block.timestamp;
        lotHashOf[n] = lotHash;
        fibreOf[n] = fibre;
        weightDagOf[n] = weightDag;
        citationsOf[n] = 0;
        countValue++;

        emit Deposited(n, lotHash, msg.sender);
    }

    /**
     * @dev Bump the citation counter for deposit n.
     * @param n The deposit id.
     */
    function cite(uint256 n) public {
        if (n == 0 || n > nextId || depositorOf[n] == address(0)) {
            revert UnknownDeposit(n);
        }
        citationsOf[n]++;
        emit Cited(n, msg.sender);
    }

    /**
     * @dev Return the full record for deposit n.
     * @param n The deposit id.
     * @return depositor The address that deposited.
     * @return time The block timestamp of deposit.
     * @return lotHash The lot hash.
     * @return fibre The fibre type.
     * @return weightDag The weight in decagrams.
     * @return citations The citation count.
     */
    function record(uint256 n)
        public
        view
        returns (
            address depositor,
            uint256 time,
            bytes32 lotHash,
            uint8 fibre,
            uint16 weightDag,
            uint256 citations
        )
    {
        if (n == 0 || n > nextId || depositorOf[n] == address(0)) {
            revert UnknownDeposit(n);
        }
        return (
            depositorOf[n],
            timeOf[n],
            lotHashOf[n],
            fibreOf[n],
            weightDagOf[n],
            citationsOf[n]
        );
    }

    /**
     * @dev Return the total number of deposits.
     * @return The count of deposits.
     */
    function count() public view returns (uint256) {
        return countValue;
    }
}