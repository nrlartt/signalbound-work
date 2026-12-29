// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title SeedVaultAccessions
/// @notice Tracks botanical seed accessions from deposit through germination testing.
contract SeedVaultAccessions {
    error NotCurator(address caller);
    error DuplicateAccession(bytes16 code);
    error AccessionNotFound(bytes16 code);
    error InvalidAccessionCode(bytes16 code);
    error InvalidCropNameLength(uint256 length);
    error InvalidSeedCount(uint256 count);
    error InvalidSeedsTaken(uint256 taken, uint256 remaining);
    error InvalidGerminatedCount(uint256 germinated, uint256 taken);
    error NotFlaggedForRegeneration(bytes16 code);
    error RegenerationExceedsLimit(uint256 newCount);
    error ZeroRegeneratedSeeds();

    event AccessionRegistered(bytes16 indexed code, string cropName, uint256 seedCount);
    event GerminationTestRecorded(
        bytes16 indexed code,
        uint256 seedsTaken,
        uint256 germinated,
        uint256 germinationPercent,
        uint256 remainingSeeds
    );
    event RegenerationFlagged(bytes16 indexed code, uint256 germinationPercent);
    event RegenerationCleared(bytes16 indexed code, uint256 addedSeeds, uint256 seedCount);

    struct Accession {
        bytes16 code;
        string cropName;
        uint256 seedCount;
        uint256 lastGerminationPercent;
        bool needsRegeneration;
    }

    address public immutable curator;
    mapping(bytes16 => Accession) private accessions;
    bytes16[] private accessionCodes;

    constructor() {
        curator = msg.sender;
    }

    modifier onlyCurator() {
        if (msg.sender != curator) revert NotCurator(msg.sender);
        _;
    }

    function registerAccession(bytes16 code, string calldata cropName, uint256 seedCount)
        external
        onlyCurator
    {
        if (code == bytes16(0)) revert InvalidAccessionCode(code);
        if (accessions[code].code != bytes16(0)) revert DuplicateAccession(code);
        uint256 cropLength = bytes(cropName).length;
        if (cropLength == 0 || cropLength > 40) revert InvalidCropNameLength(cropLength);
        if (seedCount < 100 || seedCount > 100000) revert InvalidSeedCount(seedCount);

        accessions[code] = Accession({
            code: code,
            cropName: cropName,
            seedCount: seedCount,
            lastGerminationPercent: 0,
            needsRegeneration: false
        });
        accessionCodes.push(code);

        emit AccessionRegistered(code, cropName, seedCount);
    }

    function recordGerminationTest(bytes16 code, uint256 seedsTaken, uint256 germinated)
        external
        onlyCurator
    {
        if (code == bytes16(0)) revert InvalidAccessionCode(code);
        Accession storage accession = accessions[code];
        if (accession.code == bytes16(0)) revert AccessionNotFound(code);
        if (seedsTaken == 0 || seedsTaken > 100 || seedsTaken > accession.seedCount) {
            revert InvalidSeedsTaken(seedsTaken, accession.seedCount);
        }
        if (germinated > seedsTaken) revert InvalidGerminatedCount(germinated, seedsTaken);

        accession.seedCount -= seedsTaken;
        uint256 percent = (germinated * 100) / seedsTaken;
        accession.lastGerminationPercent = percent;
        accession.needsRegeneration = percent < 85;

        emit GerminationTestRecorded(code, seedsTaken, germinated, percent, accession.seedCount);

        if (percent < 85) {
            emit RegenerationFlagged(code, percent);
        }
    }

    function addRegeneratedSeeds(bytes16 code, uint256 amount) external onlyCurator {
        if (code == bytes16(0)) revert InvalidAccessionCode(code);
        if (amount == 0) revert ZeroRegeneratedSeeds();
        Accession storage accession = accessions[code];
        if (accession.code == bytes16(0)) revert AccessionNotFound(code);
        if (!accession.needsRegeneration) revert NotFlaggedForRegeneration(code);

        uint256 newCount = accession.seedCount + amount;
        if (newCount > 100000) revert RegenerationExceedsLimit(newCount);

        accession.seedCount = newCount;
        accession.needsRegeneration = false;

        emit RegenerationCleared(code, amount, newCount);
    }

    function accessionCount() external view returns (uint256) {
        return accessionCodes.length;
    }

    function getAccession(bytes16 code) external view returns (Accession memory) {
        if (code == bytes16(0)) revert InvalidAccessionCode(code);
        Accession memory accession = accessions[code];
        if (accession.code == bytes16(0)) revert AccessionNotFound(code);
        return accession;
    }

    function needsRegeneration(bytes16 code) external view returns (bool) {
        if (code == bytes16(0)) revert InvalidAccessionCode(code);
        Accession memory accession = accessions[code];
        if (accession.code == bytes16(0)) revert AccessionNotFound(code);
        return accession.needsRegeneration;
    }
}
