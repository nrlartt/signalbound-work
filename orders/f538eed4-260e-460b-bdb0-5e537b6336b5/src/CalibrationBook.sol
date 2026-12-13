// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title CalibrationBook
/// @notice Records the latest calibration and check count for weather instruments.
/// @dev The deploying address permanently holds the inspector role.
contract CalibrationBook {
    /// @notice The caller is not the inspector.
    error NotInspector();

    /// @notice The tag violates the required ASCII or padding format.
    error BadTag();

    /// @notice The instrument kind is outside the range 0 through 3.
    error BadKind();

    /// @notice The tag has already been registered, including retired tags.
    error TagTaken();

    /// @notice No instrument has been registered under the supplied tag.
    error UnknownInstrument();

    /// @notice The instrument has already been retired.
    error Retired();

    /// @notice The absolute calibration offset exceeds 500 tenths.
    error OffsetTooLarge();

    /// @notice Emitted when an instrument is registered.
    event Registered(bytes8 indexed tag, uint8 kind);

    /// @notice Emitted when an instrument is checked against a reference.
    event Calibrated(bytes8 indexed tag, int16 offsetTenths);

    /// @notice Emitted when an instrument is permanently retired.
    event RetiredInstrument(bytes8 indexed tag);

    struct Instrument {
        uint8 kind;
        int16 lastOffset;
        uint64 lastChecked;
        uint32 checks;
        bool retired;
        bool registered;
    }

    /// @notice Address authorized to register, calibrate, and retire instruments.
    address public immutable inspector;

    mapping(bytes8 => Instrument) private _instruments;

    /// @notice Appoints the deploying address as the inspector.
    constructor() {
        inspector = msg.sender;
    }

    modifier onlyInspector() {
        if (msg.sender != inspector) revert NotInspector();
        _;
    }

    /// @notice Registers an instrument with no previous calibration.
    /// @param tag Two to eight uppercase ASCII letters or digits, right-padded with zeros.
    /// @param kind 0 for thermometer, 1 for barometer, 2 for rain gauge, or 3 for anemometer.
    function registerInstrument(bytes8 tag, uint8 kind) external onlyInspector {
        _validateTag(tag);
        if (kind > 3) revert BadKind();

        Instrument storage instrument = _instruments[tag];
        if (instrument.registered) revert TagTaken();

        instrument.kind = kind;
        instrument.registered = true;

        emit Registered(tag, kind);
    }

    /// @notice Records a reference check and replaces the previous offset.
    /// @param tag Registered, active instrument identifier.
    /// @param offsetTenths Instrument reading minus reference reading, in tenths, from -500 to 500 inclusive.
    function calibrate(bytes8 tag, int16 offsetTenths) external onlyInspector {
        Instrument storage instrument = _activeInstrument(tag);
        if (offsetTenths < -500 || offsetTenths > 500) {
            revert OffsetTooLarge();
        }

        instrument.lastOffset = offsetTenths;
        instrument.lastChecked = uint64(block.timestamp);
        instrument.checks += 1;

        emit Calibrated(tag, offsetTenths);
    }

    /// @notice Permanently prevents further calibration while preserving existing records.
    /// @param tag Registered, active instrument identifier.
    function retire(bytes8 tag) external onlyInspector {
        Instrument storage instrument = _activeInstrument(tag);
        instrument.retired = true;

        emit RetiredInstrument(tag);
    }

    /// @notice Returns the latest record for a registered instrument, including retired instruments.
    /// @param tag Registered instrument identifier.
    /// @return kind Instrument category code.
    /// @return lastOffset Latest signed calibration offset in tenths.
    /// @return lastChecked Timestamp of the latest calibration, initially zero.
    /// @return checks Number of successful calibrations.
    /// @return retired Whether the instrument has been permanently retired.
    function instrumentOf(bytes8 tag)
        external
        view
        returns (
            uint8 kind,
            int16 lastOffset,
            uint64 lastChecked,
            uint32 checks,
            bool retired
        )
    {
        Instrument storage instrument = _requireInstrument(tag);
        return (
            instrument.kind,
            instrument.lastOffset,
            instrument.lastChecked,
            instrument.checks,
            instrument.retired
        );
    }

    /// @notice Reports whether an instrument has never been checked or exceeds its permitted age.
    /// @dev Equality at the maximum age is still within the permitted interval.
    /// @param tag Registered instrument identifier.
    /// @param maxAge Maximum permitted calibration age in seconds.
    /// @return due True when a check is due under the supplied age rule.
    function isDue(bytes8 tag, uint64 maxAge) external view returns (bool due) {
        Instrument storage instrument = _requireInstrument(tag);
        return instrument.checks == 0
            || uint256(instrument.lastChecked) + uint256(maxAge) < block.timestamp;
    }

    /// @notice Subtracts the latest signed calibration offset from a raw reading.
    /// @dev The widened result accommodates every int32 reading and permitted offset.
    /// @param tag Registered instrument identifier.
    /// @param rawTenths Uncorrected instrument reading in tenths.
    /// @return correctedTenths Corrected reading in tenths.
    function corrected(bytes8 tag, int32 rawTenths)
        external
        view
        returns (int256 correctedTenths)
    {
        Instrument storage instrument = _requireInstrument(tag);
        return int256(rawTenths) - int256(instrument.lastOffset);
    }

    /// @dev Rejects leading padding, embedded gaps, unsupported characters, and short tags.
    function _validateTag(bytes8 tag) private pure {
        uint256 length;
        bool paddingStarted;

        for (uint256 i = 0; i < 8; ++i) {
            uint8 character = uint8(tag[i]);
            if (character == 0) {
                paddingStarted = true;
                continue;
            }

            bool uppercase = character >= 0x41 && character <= 0x5A;
            bool digit = character >= 0x30 && character <= 0x39;
            if (paddingStarted || (!uppercase && !digit)) revert BadTag();
            ++length;
        }

        if (length < 2) revert BadTag();
    }

    /// @dev Registration is tracked separately because kind zero is valid.
    function _requireInstrument(bytes8 tag)
        private
        view
        returns (Instrument storage instrument)
    {
        instrument = _instruments[tag];
        if (!instrument.registered) revert UnknownInstrument();
    }

    /// @dev Restricts state changes to registered instruments that remain active.
    function _activeInstrument(bytes8 tag)
        private
        view
        returns (Instrument storage instrument)
    {
        instrument = _requireInstrument(tag);
        if (instrument.retired) revert Retired();
    }
}
