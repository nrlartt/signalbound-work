// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract OzoneColumnRegistry {
    error InvalidFloor();
    error Unauthorized();
    error InvalidSector();
    error InvalidDobsonUnits();
    error InvalidBurstAlt();

    struct Sounding {
        uint16 dobsonUnits;
        uint16 burstAltHundredM;
        int16 stratTempC;
        uint64 recordedAt;
    }

    address public meteorologist;
    uint16 public depletionFloorDu;
    mapping(uint8 => Sounding) public latestSoundingData;
    mapping(uint8 => uint256) public soundingCount;

    event SoundingRecorded(uint8 indexed sectorId, uint16 dobsonUnits, uint16 burstAltHundredM, bool depletionAlert);
    event DepletionFloorUpdated(uint16 newFloorDu);

    constructor(uint16 floorDu) {
        if (floorDu < 150 || floorDu > 260) revert InvalidFloor();
        meteorologist = msg.sender;
        depletionFloorDu = floorDu;
    }

    modifier onlyMeteorologist() {
        if (msg.sender != meteorologist) revert Unauthorized();
        _;
    }

    function recordSounding(uint8 sectorId, uint16 dobsonUnits, uint16 burstAltHundredM, int16 stratTempC) external onlyMeteorologist {
        if (sectorId < 1 || sectorId > 12) revert InvalidSector();
        if (dobsonUnits < 60 || dobsonUnits > 600) revert InvalidDobsonUnits();
        if (burstAltHundredM < 50 || burstAltHundredM > 450) revert InvalidBurstAlt();
        bool alert = dobsonUnits < depletionFloorDu;
        latestSoundingData[sectorId] = Sounding({
            dobsonUnits: dobsonUnits,
            burstAltHundredM: burstAltHundredM,
            stratTempC: stratTempC,
            recordedAt: uint64(block.timestamp)
        });
        soundingCount[sectorId] += 1;
        emit SoundingRecorded(sectorId, dobsonUnits, burstAltHundredM, alert);
    }

    function latestSounding(uint8 sectorId) external view returns (Sounding memory) {
        return latestSoundingData[sectorId];
    }

    function isDepleted(uint8 sectorId) external view returns (bool) {
        Sounding memory s = latestSoundingData[sectorId];
        if (s.recordedAt == 0) return false;
        return s.dobsonUnits < depletionFloorDu;
    }

    function updateDepletionFloor(uint16 nextFloorDu) external onlyMeteorologist {
        if (nextFloorDu < 150 || nextFloorDu > 260) revert InvalidFloor();
        depletionFloorDu = nextFloorDu;
        emit DepletionFloorUpdated(nextFloorDu);
    }
}
