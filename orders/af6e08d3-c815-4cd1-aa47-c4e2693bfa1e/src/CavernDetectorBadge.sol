// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title CavernDetectorBadge
/// @notice Immutable, zero-admin ERC-721-style collectible and calibration-shift badge.
contract CavernDetectorBadge {
    uint256 public constant MAX_SUPPLY = 12_000;

    uint256 public totalSupply;
    string public name = "Cavern Detector Badge";
    string public symbol = "CDB";

    struct Badge {
        string hallCode;
        uint256 sectorIndex;
        uint256 calibrationEpoch;
    }

    struct CalibrationRun {
        address stamper;
        uint256 badgeId;
        bytes32 runHash;
        uint256 timestamp;
    }

    error SupplyCapReached();
    error InvalidBadgeId();
    error NotBadgeHolder();
    error InvalidHallCode();
    error InvalidSectorIndex();
    error InvalidCalibrationEpoch();
    error InvalidRunHash();
    error AlreadyStamped();

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event BadgeMinted(uint256 indexed tokenId, address indexed to, string hallCode, uint256 sectorIndex, uint256 calibrationEpoch);
    event CalibrationStamped(uint256 indexed badgeId, address indexed stamper, bytes32 indexed runHash, uint256 timestamp);

    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => Badge) public badges;
    mapping(bytes32 => bool) public stampedRuns;
    CalibrationRun[] public scoreboard;

    function mint(string calldata hallCode, uint256 sectorIndex, uint256 calibrationEpoch) external returns (uint256 tokenId) {
        if (totalSupply >= MAX_SUPPLY) revert SupplyCapReached();
        if (
            keccak256(bytes(hallCode)) != keccak256(bytes("HallA")) &&
            keccak256(bytes(hallCode)) != keccak256(bytes("HallB")) &&
            keccak256(bytes(hallCode)) != keccak256(bytes("HallC"))
        ) revert InvalidHallCode();
        if (sectorIndex >= 1000) revert InvalidSectorIndex();
        if (calibrationEpoch == 0) revert InvalidCalibrationEpoch();

        tokenId = ++totalSupply;
        ownerOf[tokenId] = msg.sender;
        balanceOf[msg.sender]++;
        badges[tokenId] = Badge(hallCode, sectorIndex, calibrationEpoch);
        emit Transfer(address(0), msg.sender, tokenId);
        emit BadgeMinted(tokenId, msg.sender, hallCode, sectorIndex, calibrationEpoch);
    }

    function stampCalibration(uint256 badgeId, bytes32 runHash) external {
        if (badgeId == 0 || badgeId > totalSupply) revert InvalidBadgeId();
        if (ownerOf[badgeId] != msg.sender) revert NotBadgeHolder();
        if (runHash == bytes32(0)) revert InvalidRunHash();
        if (stampedRuns[runHash]) revert AlreadyStamped();

        stampedRuns[runHash] = true;
        scoreboard.push(CalibrationRun(msg.sender, badgeId, runHash, block.timestamp));
        emit CalibrationStamped(badgeId, msg.sender, runHash, block.timestamp);
    }

    function scoreboardLength() external view returns (uint256) {
        return scoreboard.length;
    }
}
