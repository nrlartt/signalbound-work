// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title BrineBaumeOracle
/// @notice Oracle for the Ston-Mali Peljesac Saltern Network combining Baume salinity
///         (scaled 1e2) and brine temperature (tenths of Celsius) from 5 basin hydrometer stations.
/// @dev Trust boundary: only the steward (constructor argument) may manage the whitelist and config.
///      Only whitelisted stations may submit reports. Readers must refuse stale or unset consensus.
contract BrineBaumeOracle {
    address public steward;
    uint256 public maxAgeSec;
    uint256 public rainDelta;
    address[5] public stations;

    struct Report {
        uint256 baume;
        int256 temp;
        uint256 timestamp;
        bool submitted;
    }

    mapping(address => Report) public reports;

    uint256 public consensusBaume;
    int256 public consensusTemp;
    uint256 public consensusTimestamp;
    bool public hasConsensus;

    event ReportSubmitted(address indexed station, uint256 baume, int256 temp, uint256 timestamp);
    event ConsensusUpdated(uint256 baume, int256 temp, uint256 timestamp);
    event RainDilutionAlert(uint256 previousBaume, uint256 newBaume, uint256 delta);

    error Unauthorized();
    error NotWhitelisted();
    error StaleReport();
    error OutOfRange();
    error InsufficientReports();
    error UnsetFeed();

    /// @param steward_ The address allowed to manage whitelist and configuration.
    /// @param maxAgeSec_ Maximum age in seconds for a report/consensus to be considered fresh.
    /// @param rainDelta_ Baume drop threshold (scaled 1e2) that triggers RainDilutionAlert.
    /// @param stations_ The 5 initial basin hydrometer station addresses.
    constructor(address steward_, uint256 maxAgeSec_, uint256 rainDelta_, address[5] memory stations_) {
        steward = steward_;
        maxAgeSec = maxAgeSec_;
        rainDelta = rainDelta_;
        for (uint256 i = 0; i < 5; i++) {
            stations[i] = stations_[i];
        }
    }

    modifier onlySteward() {
        if (msg.sender != steward) revert Unauthorized();
        _;
    }

    /// @notice Replace a station in the whitelist.
    function setStation(uint8 index, address station) external onlySteward {
        if (index >= 5) revert OutOfRange();
        stations[index] = station;
    }

    /// @notice Update the staleness cutoff.
    function setMaxAge(uint256 maxAgeSec_) external onlySteward {
        maxAgeSec = maxAgeSec_;
    }

    /// @notice Update the rain dilution delta threshold.
    function setRainDelta(uint256 rainDelta_) external onlySteward {
        rainDelta = rainDelta_;
    }

    /// @notice Returns true if the station is in the whitelist.
    function isWhitelisted(address station) public view returns (bool) {
        for (uint256 i = 0; i < 5; i++) {
            if (stations[i] == station) return true;
        }
        return false;
    }

    /// @notice Returns true if the station has a submitted report that is not stale.
    function isFresh(address station) public view returns (bool) {
        Report memory r = reports[station];
        if (!r.submitted) return false;
        if (block.timestamp < r.timestamp) return false;
        return block.timestamp - r.timestamp <= maxAgeSec;
    }

    /// @notice Submit a range-checked report from a whitelisted station.
    /// @param baume Baume salinity reading scaled by 1e2 (0 to 3000).
    /// @param temp Brine temperature in tenths of Celsius (-500 to 1000).
    /// @param timestamp The observation timestamp.
    function submitReport(uint256 baume, int256 temp, uint256 timestamp) external {
        if (!isWhitelisted(msg.sender)) revert NotWhitelisted();
        if (baume > 3000) revert OutOfRange();
        if (temp < -500 || temp > 1000) revert OutOfRange();
        if (timestamp > block.timestamp) revert StaleReport();
        if (block.timestamp - timestamp > maxAgeSec) revert StaleReport();

        reports[msg.sender] = Report({
            baume: baume,
            temp: temp,
            timestamp: timestamp,
            submitted: true
        });

        _tryConsensus();

        emit ReportSubmitted(msg.sender, baume, temp, timestamp);
    }

    /// @dev Computes median consensus from fresh whitelisted stations when at least 3 are available.
    function _tryConsensus() internal {
        address[] memory fresh = new address[](5);
        uint256 count = 0;
        for (uint256 i = 0; i < 5; i++) {
            address st = stations[i];
            if (st != address(0) && isFresh(st)) {
                fresh[count] = st;
                count++;
            }
        }
        if (count < 3) return;

        uint256[] memory baumes = new uint256[](count);
        int256[] memory temps = new int256[](count);
        for (uint256 i = 0; i < count; i++) {
            Report memory r = reports[fresh[i]];
            baumes[i] = r.baume;
            temps[i] = r.temp;
        }

        _sortUint(baumes);
        _sortInt(temps);

        uint256 newBaume = baumes[count / 2];
        int256 newTemp = temps[count / 2];
        uint256 newTimestamp = block.timestamp;

        if (hasConsensus && consensusBaume > newBaume && consensusBaume - newBaume > rainDelta) {
            emit RainDilutionAlert(consensusBaume, newBaume, consensusBaume - newBaume);
        }

        consensusBaume = newBaume;
        consensusTemp = newTemp;
        consensusTimestamp = newTimestamp;
        hasConsensus = true;
        emit ConsensusUpdated(newBaume, newTemp, newTimestamp);
    }

    function _sortUint(uint256[] memory arr) internal pure {
        for (uint256 i = 1; i < arr.length; i++) {
            uint256 key = arr[i];
            uint256 j = i;
            while (j > 0 && arr[j - 1] > key) {
                arr[j] = arr[j - 1];
                j--;
            }
            arr[j] = key;
        }
    }

    function _sortInt(int256[] memory arr) internal pure {
        for (uint256 i = 1; i < arr.length; i++) {
            int256 key = arr[i];
            uint256 j = i;
            while (j > 0 && arr[j - 1] > key) {
                arr[j] = arr[j - 1];
                j--;
            }
            arr[j] = key;
        }
    }

    /// @notice Read the latest consensus. Reverts if unset or stale.
    /// @return baume Median Baume salinity (scaled 1e2).
    /// @return temp Median brine temperature (tenths of Celsius).
    /// @return timestamp The consensus timestamp.
    function readConsensus() external view returns (uint256 baume, int256 temp, uint256 timestamp) {
        if (!hasConsensus) revert UnsetFeed();
        if (block.timestamp - consensusTimestamp > maxAgeSec) revert StaleReport();
        return (consensusBaume, consensusTemp, consensusTimestamp);
    }
}
