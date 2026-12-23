pragma solidity 0.8.24;

contract DryingLoftBays {
    address public immutable loftKeeper;

    struct Bay {
        bool exists;
        uint16 maxCoilKg;
        address owner;
        uint16 coilKg;
    }

    mapping(uint8 => Bay) public bays;
    uint256 private _bayCount;
    uint256 private _emptyBayCount;

    error NotLoftKeeper();
    error BadBay();
    error BadLoad();
    error BayExists();
    error NoSuchBay();
    error BayTaken();
    error CoilTooHeavy();
    error NotOwnerOrKeeper();
    error BayEmpty();

    event BayOpened(uint8 indexed bayId, uint16 maxCoilKg);
    event CoilHung(uint8 indexed bayId, address indexed owner, uint16 coilKg);
    event CoilTakenDown(uint8 indexed bayId, address indexed owner);

    constructor() {
        loftKeeper = msg.sender;
    }

    function openBay(uint8 bayId, uint16 maxCoilKg) external {
        if (msg.sender != loftKeeper) revert NotLoftKeeper();
        if (bayId < 1 || bayId > 30) revert BadBay();
        if (maxCoilKg < 5 || maxCoilKg > 400) revert BadLoad();
        if (bays[bayId].exists) revert BayExists();

        bays[bayId] = Bay({
            exists: true,
            maxCoilKg: maxCoilKg,
            owner: address(0),
            coilKg: 0
        });
        _bayCount++;
        _emptyBayCount++;

        emit BayOpened(bayId, maxCoilKg);
    }

    function hangCoil(uint8 bayId, uint16 coilKg) external {
        Bay storage bay = bays[bayId];
        if (!bay.exists) revert NoSuchBay();
        if (bay.coilKg > 0) revert BayTaken();
        if (coilKg == 0 || coilKg > bay.maxCoilKg) revert CoilTooHeavy();

        bay.owner = msg.sender;
        bay.coilKg = coilKg;
        _emptyBayCount--;

        emit CoilHung(bayId, msg.sender, coilKg);
    }

    function takeDown(uint8 bayId) external {
        Bay storage bay = bays[bayId];
        if (!bay.exists) revert NoSuchBay();
        if (bay.coilKg == 0) revert BayEmpty();
        if (msg.sender != bay.owner && msg.sender != loftKeeper) revert NotOwnerOrKeeper();

        bay.owner = address(0);
        bay.coilKg = 0;
        _emptyBayCount++;

        emit CoilTakenDown(bayId, bay.owner);
    }

    function bayOf(uint8 bayId) external view returns (bool exists, uint16 maxCoilKg, address owner, uint16 coilKg) {
        Bay storage bay = bays[bayId];
        return (bay.exists, bay.maxCoilKg, bay.owner, bay.coilKg);
    }

    function emptyBayCount() external view returns (uint256) {
        return _emptyBayCount;
    }

    function bayCount() external view returns (uint256) {
        return _bayCount;
    }
}
