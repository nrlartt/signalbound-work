// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/ForecastBook.sol";

contract ForecastBookTest is Test {
    ForecastBook public forecastBook;
    address public resolver;
    address public forecaster;
    address public other;
    bytes32 public constant MATCH_ID = bytes32(uint256(1));

    function setUp() public {
        resolver = makeAddr("resolver");
        forecaster = makeAddr("forecaster");
        other = makeAddr("other");
        forecastBook = new ForecastBook(resolver);
    }

    function test_SubmitAndScoreHomeWin() public {
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 7000);
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);

        uint256 score = forecastBook.brierOf(MATCH_ID, forecaster);
        assertEq(score, 9000000, "home win brier score");
    }

    function test_SubmitAndScoreHomeLoss() public {
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 2500);
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, false);

        uint256 score = forecastBook.brierOf(MATCH_ID, forecaster);
        assertEq(score, 6250000, "home loss brier score");
    }

    function test_PerfectForecastScoresZero() public {
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 10000);
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);

        uint256 score = forecastBook.brierOf(MATCH_ID, forecaster);
        assertEq(score, 0, "perfect forecast");
    }

    function test_WorstForecastScoresMax() public {
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 0);
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);

        uint256 score = forecastBook.brierOf(MATCH_ID, forecaster);
        assertEq(score, 100000000, "worst forecast");
    }

    function test_BadProbabilityReverts() public {
        vm.expectRevert(ForecastBook.BadProbability.selector);
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 10001);
    }

    function test_DoubleSubmitReverts() public {
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 7000);
        vm.expectRevert(ForecastBook.AlreadySubmitted.selector);
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 3000);
    }

    function test_OnlyResolverResolves() public {
        vm.expectRevert(ForecastBook.NotResolver.selector);
        vm.prank(other);
        forecastBook.resolve(MATCH_ID, true);
    }

    function test_SubmitAfterResolveReverts() public {
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);
        vm.expectRevert(ForecastBook.Resolved.selector);
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 7000);
    }

    function test_ResolvedTakesPrecedenceOverBadProbabilityAfterResolution() public {
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);
        vm.expectRevert(ForecastBook.Resolved.selector);
        vm.prank(forecaster);
        forecastBook.submit(MATCH_ID, 10001);
    }

    function test_NoForecastForUnsetSentinel() public {
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);

        vm.expectRevert(ForecastBook.NoForecast.selector);
        forecastBook.brierOf(MATCH_ID, other);
    }

    function test_NotResolvedBeforeResolution() public {
        vm.expectRevert(ForecastBook.NotResolved.selector);
        forecastBook.brierOf(MATCH_ID, forecaster);
    }

    function test_SecondResolveReverts() public {
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, true);
        vm.expectRevert(ForecastBook.Resolved.selector);
        vm.prank(resolver);
        forecastBook.resolve(MATCH_ID, false);
    }
}