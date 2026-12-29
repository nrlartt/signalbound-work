// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AltiplanoMirrorOracle {
    error NotCurator();
    error StationNotAllowed();
    error InvalidRange();
    error StaleValue();
    error InsufficientFreshStations();
    error FeedUnset();

    event StationAllowed(address station, bool allowed);
    event Submission(address indexed station, uint256 filmDepthMm, uint256 albedoX10, uint256 timestamp);
    event MirrorOnset(uint256 medianFilmDepthMm, uint256 timestamp);

    address public curator;
    uint256 public freshnessWindow;
    uint256 public filmThresholdMm;
    uint256 public minStations = 4;

    mapping(address => bool) public allowedStations;
    mapping(address => uint256) public filmDepthMm;
    mapping(address => uint256) public albedoX10;
    mapping(address => uint256) public lastReported;

    address[] public stations;
    uint256 public previousMedianFilm;
    bool public hasPreviousMedian;
    uint256 public lastMedianTimestamp;

    constructor(address _curator, uint256 _freshnessWindow, uint256 _filmThresholdMm) {
        curator = _curator;
        freshnessWindow = _freshnessWindow;
        filmThresholdMm = _filmThresholdMm;
    }

    modifier onlyCurator() {
        if (msg.sender != curator) revert NotCurator();
        _;
    }

    function setStation(address station, bool allowed) external onlyCurator {
        if (allowed) {
            bool found;
            for (uint256 i; i < stations.length; i++) {
                if (stations[i] == station) {
                    found = true;
                    break;
                }
            }
            if (!found) stations.push(station);
        } else {
            for (uint256 i; i < stations.length; i++) {
                if (stations[i] == station) {
                    stations[i] = stations[stations.length - 1];
                    stations.pop();
                    break;
                }
            }
        }
        allowedStations[station] = allowed;
        emit StationAllowed(station, allowed);
    }

    function submit(uint256 film, uint256 albedo, uint256 timestamp) external {
        if (!allowedStations[msg.sender]) revert StationNotAllowed();
        if (film > 1000 || albedo > 1000) revert InvalidRange();
        if (timestamp > block.timestamp) revert InvalidRange();
        filmDepthMm[msg.sender] = film;
        albedoX10[msg.sender] = albedo;
        lastReported[msg.sender] = timestamp;
        emit Submission(msg.sender, film, albedo, timestamp);

        if (freshCount() >= minStations) {
            uint256 medFilm = medianFilm();
            bool crossed = !hasPreviousMedian
                ? medFilm >= filmThresholdMm
                : previousMedianFilm < filmThresholdMm && medFilm >= filmThresholdMm;
            if (crossed) emit MirrorOnset(medFilm, block.timestamp);
            previousMedianFilm = medFilm;
            hasPreviousMedian = true;
            lastMedianTimestamp = block.timestamp;
        }
    }

    function isFresh(address s) public view returns (bool) {
        if (lastReported[s] == 0) return false;
        return block.timestamp - lastReported[s] <= freshnessWindow;
    }

    function freshCount() public view returns (uint256 c) {
        for (uint256 i; i < stations.length; i++) {
            if (allowedStations[stations[i]] && isFresh(stations[i])) c++;
        }
    }

    function _collect() internal view returns (uint256[] memory f, uint256[] memory a) {
        uint256 n = 0;
        for (uint256 i; i < stations.length; i++) {
            if (allowedStations[stations[i]] && isFresh(stations[i])) n++;
        }
        f = new uint256[](n);
        a = new uint256[](n);
        uint256 idx;
        for (uint256 i; i < stations.length; i++) {
            if (allowedStations[stations[i]] && isFresh(stations[i])) {
                f[idx] = filmDepthMm[stations[i]];
                a[idx] = albedoX10[stations[i]];
                idx++;
            }
        }
    }

    function medianFilm() public view returns (uint256) {
        (uint256[] memory f,) = _collect();
        if (f.length < minStations) revert InsufficientFreshStations();
        for (uint256 i; i < f.length; i++) for (uint256 j = i + 1; j < f.length; j++) if (f[j] < f[i]) { uint256 t = f[i]; f[i] = f[j]; f[j] = t; }
        if (f.length % 2 == 1) return f[f.length / 2];
        return (f[f.length / 2 - 1] + f[f.length / 2]) / 2;
    }

    function medianAlbedo() public view returns (uint256) {
        (, uint256[] memory a) = _collect();
        if (a.length < minStations) revert InsufficientFreshStations();
        for (uint256 i; i < a.length; i++) for (uint256 j = i + 1; j < a.length; j++) if (a[j] < a[i]) { uint256 t = a[i]; a[i] = a[j]; a[j] = t; }
        if (a.length % 2 == 1) return a[a.length / 2];
        return (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
    }

    function read() external view returns (uint256 film, uint256 albedo) {
        if (freshCount() < minStations) revert InsufficientFreshStations();
        if (lastMedianTimestamp == 0 || block.timestamp - lastMedianTimestamp > freshnessWindow) revert StaleValue();
        film = medianFilm();
        albedo = medianAlbedo();
    }
}
