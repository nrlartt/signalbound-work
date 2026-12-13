// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title SondeLog
/// @notice Records radiosonde launches, bursts and lost flights.
/// @dev Flight identifiers begin at one. Serial numbers remain reserved permanently.
contract SondeLog {
    /// @notice The caller is not the duty forecaster.
    error NotForecaster();

    /// @notice The caller is not an authorized launcher.
    error NotLauncher();

    /// @notice Balloon mass must be between 100 and 3000 grams inclusive.
    error BadBalloon();

    /// @notice The serial number has already been recorded.
    error SerialUsed();

    /// @notice The flight does not exist or has already ended.
    error NotAirborne();

    /// @notice Burst altitude must be between 1000 and 45000 metres inclusive.
    error BadAltitude();

    /// @notice Emitted when a radiosonde is launched.
    event Launched(uint256 indexed id, bytes6 serial);

    /// @notice Emitted when a balloon bursts.
    event Burst(uint256 indexed id, uint32 altitude);

    /// @notice Emitted when an airborne flight is declared lost.
    event Lost(uint256 indexed id);

    /// @notice Emitted when the forecaster authorizes a launcher.
    event LauncherAdded(address indexed launcher);

    /// @notice Emitted when the forecaster revokes launcher authorization.
    event LauncherRemoved(address indexed launcher);

    uint8 private constant AIRBORNE = 0;
    uint8 private constant BURST = 1;
    uint8 private constant LOST = 2;

    uint16 private constant MIN_BALLOON_GRAMS = 100;
    uint16 private constant MAX_BALLOON_GRAMS = 3000;
    uint32 private constant MIN_ALTITUDE_METRES = 1000;
    uint32 private constant MAX_ALTITUDE_METRES = 45000;

    struct Flight {
        bytes6 serial;
        address launcher;
        uint16 balloonGrams;
        uint8 state;
        uint64 launchedAt;
        uint64 burstAt;
        uint32 altitude;
        int16 minTemp;
    }

    /// @notice The deploying account and permanent duty forecaster.
    address public immutable forecaster;

    /// @notice Whether an account is currently authorized to manage flights.
    mapping(address => bool) public launchers;

    /// @notice Number of flights that have not burst or been declared lost.
    uint256 public airborneCount;

    /// @notice Flight ID with the greatest burst altitude, or zero before any burst.
    /// @dev Equal altitudes favor the smallest flight ID.
    uint256 public highestFlight;

    /// @notice Total number of flights launched, including completed and lost flights.
    uint256 public flightCount;

    mapping(uint256 => Flight) private _flights;
    mapping(bytes6 => bool) private _usedSerials;
    mapping(address => uint256[]) private _launcherFlights;

    modifier onlyForecaster() {
        if (msg.sender != forecaster) revert NotForecaster();
        _;
    }

    modifier onlyLauncher() {
        if (!launchers[msg.sender]) revert NotLauncher();
        _;
    }

    /// @notice Assigns the deploying account as the duty forecaster.
    constructor() {
        forecaster = msg.sender;
    }

    /// @notice Authorizes an account to launch and finalize flights.
    /// @param launcher Account to authorize.
    function addLauncher(address launcher) external onlyForecaster {
        if (!launchers[launcher]) {
            launchers[launcher] = true;
            emit LauncherAdded(launcher);
        }
    }

    /// @notice Revokes an account's permission without changing its flight history.
    /// @param launcher Account whose authorization should be revoked.
    function removeLauncher(address launcher) external onlyForecaster {
        if (launchers[launcher]) {
            launchers[launcher] = false;
            emit LauncherRemoved(launcher);
        }
    }

    /// @notice Records a new airborne radiosonde flight.
    /// @param sondeSerial Unique six-byte serial number.
    /// @param balloonGrams Balloon mass in grams, from 100 through 3000.
    /// @return id The newly allocated sequential flight identifier.
    function launch(bytes6 sondeSerial, uint16 balloonGrams)
        external
        onlyLauncher
        returns (uint256 id)
    {
        if (balloonGrams < MIN_BALLOON_GRAMS || balloonGrams > MAX_BALLOON_GRAMS) {
            revert BadBalloon();
        }
        if (_usedSerials[sondeSerial]) revert SerialUsed();

        id = ++flightCount;
        _usedSerials[sondeSerial] = true;
        _flights[id] = Flight({
            serial: sondeSerial,
            launcher: msg.sender,
            balloonGrams: balloonGrams,
            state: AIRBORNE,
            launchedAt: uint64(block.timestamp),
            burstAt: 0,
            altitude: 0,
            minTemp: 0
        });
        _launcherFlights[msg.sender].push(id);
        ++airborneCount;

        emit Launched(id, sondeSerial);
    }

    /// @notice Records the burst of an airborne balloon and its observations.
    /// @param id Existing airborne flight identifier.
    /// @param altitudeMetres Burst altitude in metres, from 1000 through 45000.
    /// @param minTempTenths Minimum observed temperature in tenths of a degree Celsius.
    function burst(uint256 id, uint32 altitudeMetres, int16 minTempTenths)
        external
        onlyLauncher
    {
        Flight storage flight = _requireAirborne(id);
        if (altitudeMetres < MIN_ALTITUDE_METRES || altitudeMetres > MAX_ALTITUDE_METRES) {
            revert BadAltitude();
        }

        flight.state = BURST;
        flight.burstAt = uint64(block.timestamp);
        flight.altitude = altitudeMetres;
        flight.minTemp = minTempTenths;
        --airborneCount;

        uint256 leader = highestFlight;
        uint32 leaderAltitude = _flights[leader].altitude;
        if (
            leader == 0 || altitudeMetres > leaderAltitude
                || (altitudeMetres == leaderAltitude && id < leader)
        ) {
            highestFlight = id;
        }

        emit Burst(id, altitudeMetres);
    }

    /// @notice Declares an airborne flight lost without recording a burst.
    /// @param id Existing airborne flight identifier.
    function lost(uint256 id) external onlyLauncher {
        Flight storage flight = _requireAirborne(id);
        flight.state = LOST;
        --airborneCount;
        emit Lost(id);
    }

    /// @notice Reads the stored observations and lifecycle state of a flight.
    /// @param id Flight identifier, beginning at one.
    /// @return serial Six-byte radiosonde serial number.
    /// @return launcher Account that originally launched the balloon.
    /// @return balloonGrams Balloon mass in grams.
    /// @return state Zero for airborne, one for burst, or two for lost.
    /// @return launchedAt Launch timestamp in Unix seconds.
    /// @return burstAt Burst timestamp in Unix seconds, or zero until a burst is recorded.
    /// @return altitude Burst altitude in metres, or zero without a burst.
    /// @return minTemp Minimum temperature in tenths of a degree Celsius.
    function flightOf(uint256 id)
        external
        view
        returns (
            bytes6 serial,
            address launcher,
            uint16 balloonGrams,
            uint8 state,
            uint64 launchedAt,
            uint64 burstAt,
            uint32 altitude,
            int16 minTemp
        )
    {
        if (id == 0 || id > flightCount) revert NotAirborne();
        Flight storage flight = _flights[id];
        return (
            flight.serial,
            flight.launcher,
            flight.balloonGrams,
            flight.state,
            flight.launchedAt,
            flight.burstAt,
            flight.altitude,
            flight.minTemp
        );
    }

    /// @notice Lists every flight originally launched by an account in ascending ID order.
    /// @param launcher Account whose launch history should be returned.
    /// @return ids Flight identifiers, including airborne, burst and lost flights.
    function flightsBy(address launcher) external view returns (uint256[] memory ids) {
        return _launcherFlights[launcher];
    }

    /// @dev Explicit existence checks prevent an empty mapping entry from appearing airborne.
    function _requireAirborne(uint256 id) private view returns (Flight storage flight) {
        if (id == 0 || id > flightCount) revert NotAirborne();
        flight = _flights[id];
        if (flight.state != AIRBORNE) revert NotAirborne();
    }
}
