// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CloudChamberLog
/// @notice Records particle track observations from student cloud chamber sessions.
contract CloudChamberLog {
    /// @notice Address of the lab supervisor who manages demonstrators and flags observations.
    address public labSupervisor;

    /// @notice A recorded particle track observation.
    struct Observation {
        uint16 sessionNumber;
        uint8 particleType;
        uint16 trackLengthMm;
        int8 curvatureCode;
        address demonstrator;
        bool misidentified;
    }

    /// @notice Whether an address is authorized as a demonstrator.
    mapping(address => bool) public isDemonstrator;

    /// @notice Number of observations recorded in a session.
    mapping(uint16 => uint256) public sessionObservationCount;

    Observation[] private observations;
    uint256[4] private particleCounts;

    /// @notice Emitted when a demonstrator is authorized.
    /// @param demonstrator The authorized demonstrator address.
    event DemonstratorAuthorized(address indexed demonstrator);

    /// @notice Emitted when a demonstrator is removed.
    /// @param demonstrator The removed demonstrator address.
    event DemonstratorRemoved(address indexed demonstrator);

    /// @notice Emitted when an observation is recorded.
    /// @param observationId The id of the recorded observation.
    /// @param sessionNumber The session number.
    /// @param particleType The particle type code.
    /// @param trackLengthMm The track length in millimetres.
    /// @param curvatureCode The curvature code.
    /// @param demonstrator The demonstrator who recorded the observation.
    event ObservationRecorded(
        uint256 indexed observationId,
        uint16 indexed sessionNumber,
        uint8 particleType,
        uint16 trackLengthMm,
        int8 curvatureCode,
        address indexed demonstrator
    );

    /// @notice Emitted when an observation is flagged as a misidentification.
    /// @param observationId The id of the flagged observation.
    event MisidentificationFlagged(uint256 indexed observationId);

    /// @notice Reverts when caller is not the lab supervisor.
    error NotLabSupervisor();
    /// @notice Reverts when caller is not an authorized demonstrator.
    error NotDemonstrator();
    /// @notice Reverts when session number is zero.
    error ZeroSessionNumber();
    /// @notice Reverts when particle type is outside 1-4.
    error InvalidParticleType();
    /// @notice Reverts when track length is outside 1-300 mm.
    error InvalidTrackLength();
    /// @notice Reverts when curvature code is outside -100 to 100.
    error InvalidCurvatureCode();
    /// @notice Reverts when a session already has 50 observations.
    error SessionFull();
    /// @notice Reverts when an observation id does not exist.
    error ObservationNotFound();

    modifier onlyLabSupervisor() {
        if (msg.sender != labSupervisor) revert NotLabSupervisor();
        _;
    }

    modifier onlyDemonstrator() {
        if (!isDemonstrator[msg.sender]) revert NotDemonstrator();
        _;
    }

    /// @notice Sets the deployer as the lab supervisor.
    constructor() {
        labSupervisor = msg.sender;
    }

    /// @notice Authorizes a demonstrator to record observations.
    /// @param demonstrator The address to authorize.
    function authorizeDemonstrator(address demonstrator) external onlyLabSupervisor {
        isDemonstrator[demonstrator] = true;
        emit DemonstratorAuthorized(demonstrator);
    }

    /// @notice Removes a demonstrator's authorization.
    /// @param demonstrator The address to remove.
    function removeDemonstrator(address demonstrator) external onlyLabSupervisor {
        isDemonstrator[demonstrator] = false;
        emit DemonstratorRemoved(demonstrator);
    }

    /// @notice Records a new particle track observation.
    /// @param sessionNumber The session number, must be nonzero.
    /// @param particleType The particle type: 1 alpha, 2 beta, 3 muon, 4 cosmic shower.
    /// @param trackLengthMm The track length in millimetres, 1 to 300.
    /// @param curvatureCode The curvature code, -100 to 100.
    /// @return observationId The id of the newly recorded observation.
    function recordObservation(
        uint16 sessionNumber,
        uint8 particleType,
        uint16 trackLengthMm,
        int8 curvatureCode
    ) external onlyDemonstrator returns (uint256 observationId) {
        if (sessionNumber == 0) revert ZeroSessionNumber();
        if (particleType < 1 || particleType > 4) revert InvalidParticleType();
        if (trackLengthMm < 1 || trackLengthMm > 300) revert InvalidTrackLength();
        if (curvatureCode < -100 || curvatureCode > 100) revert InvalidCurvatureCode();
        if (sessionObservationCount[sessionNumber] >= 50) revert SessionFull();

        observationId = observations.length;
        observations.push(
            Observation({
                sessionNumber: sessionNumber,
                particleType: particleType,
                trackLengthMm: trackLengthMm,
                curvatureCode: curvatureCode,
                demonstrator: msg.sender,
                misidentified: false
            })
        );
        sessionObservationCount[sessionNumber] += 1;
        particleCounts[particleType - 1] += 1;

        emit ObservationRecorded(
            observationId,
            sessionNumber,
            particleType,
            trackLengthMm,
            curvatureCode,
            msg.sender
        );
    }

    /// @notice Flags an observation as a misidentification without deleting it.
    /// @param observationId The id of the observation to flag.
    function markMisidentification(uint256 observationId) external onlyLabSupervisor {
        if (observationId >= observations.length) revert ObservationNotFound();
        observations[observationId].misidentified = true;
        emit MisidentificationFlagged(observationId);
    }

    /// @notice Returns the total number of observations.
    /// @return The total observation count.
    function totalObservations() external view returns (uint256) {
        return observations.length;
    }

    /// @notice Returns one observation by id.
    /// @param observationId The id of the observation.
    /// @return The observation data.
    function getObservation(uint256 observationId) external view returns (Observation memory) {
        if (observationId >= observations.length) revert ObservationNotFound();
        return observations[observationId];
    }

    /// @notice Returns observation counts per particle type.
    /// @return counts Counts for alpha, beta, muon, and cosmic shower in order.
    function countsByParticleType() external view returns (uint256[4] memory counts) {
        for (uint256 i = 0; i < 4; i++) {
            counts[i] = particleCounts[i];
        }
    }
}
