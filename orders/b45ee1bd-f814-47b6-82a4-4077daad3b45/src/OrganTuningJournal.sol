// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract OrganTuningJournal {
    address public masterBuilder;

    struct Pipe {
        int8 deviationBefore;
        int8 deviationAfter;
    }

    struct Session {
        address tuner;
        bytes32 stopName;
        uint256 organId;
        bool closed;
        bool satisfactory;
        uint256 pipeCount;
        mapping(uint8 => Pipe) pipes;
        mapping(uint8 => bool) hasPipe;
    }

    mapping(address => bool) public licensed;
    uint256 public sessionCount;
    mapping(uint256 => Session) private sessions;

    event TunerLicensed(address indexed tuner);
    event TunerRevoked(address indexed tuner);
    event SessionOpened(uint256 indexed sessionId, address indexed tuner, bytes32 stopName, uint256 organId);
    event PipeMeasured(uint256 indexed sessionId, uint8 note, int8 deviationBefore, int8 deviationAfter);
    event SessionClosed(uint256 indexed sessionId, bool satisfactory);

    error NotMasterBuilder();
    error NotLicensed();
    error InvalidStopName();
    error InvalidOrganId();
    error InvalidNote();
    error InvalidDeviation();
    error DuplicateNote();
    error SessionClosedError();
    error NotSessionTuner();
    error EmptySession();
    error SessionNotFound();

    constructor() {
        masterBuilder = msg.sender;
    }

    modifier onlyMaster() {
        if (msg.sender != masterBuilder) revert NotMasterBuilder();
        _;
    }

    function licenseTuner(address tuner) external onlyMaster {
        licensed[tuner] = true;
        emit TunerLicensed(tuner);
    }

    function revokeTuner(address tuner) external onlyMaster {
        licensed[tuner] = false;
        emit TunerRevoked(tuner);
    }

    function openSession(bytes32 stopName, uint256 organId) external returns (uint256 sessionId) {
        if (!licensed[msg.sender]) revert NotLicensed();
        if (stopName == bytes32(0)) revert InvalidStopName();
        if (organId == 0) revert InvalidOrganId();
        sessionId = ++sessionCount;
        Session storage s = sessions[sessionId];
        s.tuner = msg.sender;
        s.stopName = stopName;
        s.organId = organId;
        emit SessionOpened(sessionId, msg.sender, stopName, organId);
    }

    function addMeasurement(uint256 sessionId, uint8 note, int8 deviationBefore, int8 deviationAfter) external {
        Session storage s = sessions[sessionId];
        if (s.tuner == address(0)) revert SessionNotFound();
        if (s.closed) revert SessionClosedError();
        if (msg.sender != s.tuner) revert NotSessionTuner();
        if (note < 36 || note > 96) revert InvalidNote();
        if (deviationBefore < -100 || deviationBefore > 100) revert InvalidDeviation();
        if (deviationAfter < -100 || deviationAfter > 100) revert InvalidDeviation();
        if (s.hasPipe[note]) revert DuplicateNote();
        s.pipes[note] = Pipe(deviationBefore, deviationAfter);
        s.hasPipe[note] = true;
        s.pipeCount++;
        emit PipeMeasured(sessionId, note, deviationBefore, deviationAfter);
    }

    function closeSession(uint256 sessionId) external {
        Session storage s = sessions[sessionId];
        if (s.tuner == address(0)) revert SessionNotFound();
        if (s.closed) revert SessionClosedError();
        if (msg.sender != s.tuner) revert NotSessionTuner();
        if (s.pipeCount == 0) revert EmptySession();
        bool sat = true;
        for (uint8 n = 36; n <= 96; n++) {
            if (s.hasPipe[n]) {
                int8 devAfter = s.pipes[n].deviationAfter;
                if (devAfter < -5 || devAfter > 5) {
                    sat = false;
                    break;
                }
            }
            if (n == 96) break;
        }
        s.closed = true;
        s.satisfactory = sat;
        emit SessionClosed(sessionId, sat);
    }

    function getSession(uint256 sessionId) external view returns (address tuner, bytes32 stopName, uint256 organId, bool closed, bool satisfactory, uint256 pipeCount) {
        Session storage s = sessions[sessionId];
        if (s.tuner == address(0)) revert SessionNotFound();
        return (s.tuner, s.stopName, s.organId, s.closed, s.satisfactory, s.pipeCount);
    }

    function getPipe(uint256 sessionId, uint8 note) external view returns (int8 deviationBefore, int8 deviationAfter, bool exists) {
        Session storage s = sessions[sessionId];
        if (s.tuner == address(0)) revert SessionNotFound();
        exists = s.hasPipe[note];
        if (exists) {
            deviationBefore = s.pipes[note].deviationBefore;
            deviationAfter = s.pipes[note].deviationAfter;
        }
    }

    function getNotes(uint256 sessionId) external view returns (uint8[] memory notes) {
        Session storage s = sessions[sessionId];
        if (s.tuner == address(0)) revert SessionNotFound();
        notes = new uint8[](s.pipeCount);
        uint256 idx = 0;
        for (uint8 n = 36; n <= 96; n++) {
            if (s.hasPipe[n]) {
                notes[idx++] = n;
            }
            if (n == 96) break;
        }
    }
}
