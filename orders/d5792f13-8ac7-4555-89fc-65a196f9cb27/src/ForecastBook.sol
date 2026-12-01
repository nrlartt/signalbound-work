// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract ForecastBook {
    address public immutable resolver;

    event MatchResolved(bytes32 indexed matchId, bool homeWon);

    error BadProbability();
    error AlreadySubmitted();
    error Resolved();
    error NotResolver();
    error NotResolved();
    error NoForecast();

    struct Forecast {
        uint16 homeWinBps;
        bool submitted;
    }

    struct Match {
        bool resolved;
        bool homeWon;
        mapping(address => Forecast) forecasts;
    }

    mapping(bytes32 => Match) internal matches;

    constructor(address _resolver) {
        resolver = _resolver;
    }

    function submit(bytes32 matchId, uint16 homeWinBps) public {
        Match storage matchData = matches[matchId];

        if (matchData.resolved) {
            revert Resolved();
        }

        if (homeWinBps > 10000) {
            revert BadProbability();
        }

        Forecast storage forecast = matchData.forecasts[msg.sender];
        if (forecast.submitted) {
            revert AlreadySubmitted();
        }

        forecast.submitted = true;
        forecast.homeWinBps = homeWinBps;
    }

    function resolve(bytes32 matchId, bool homeWon) public {
        if (msg.sender != resolver) {
            revert NotResolver();
        }

        Match storage matchData = matches[matchId];
        if (matchData.resolved) {
            revert Resolved();
        }

        matchData.resolved = true;
        matchData.homeWon = homeWon;

        emit MatchResolved(matchId, homeWon);
    }

    function brierOf(bytes32 matchId, address forecaster) public view returns (uint256) {
        Match storage matchData = matches[matchId];
        if (!matchData.resolved) {
            revert NotResolved();
        }

        Forecast storage forecast = matchData.forecasts[forecaster];
        if (!forecast.submitted) {
            revert NoForecast();
        }

        uint256 outcome = matchData.homeWon ? 10000 : 0;
        uint256 forecastBps = uint256(forecast.homeWinBps);
        uint256 diff = forecastBps > outcome ? forecastBps - outcome : outcome - forecastBps;
        return diff * diff;
    }
}