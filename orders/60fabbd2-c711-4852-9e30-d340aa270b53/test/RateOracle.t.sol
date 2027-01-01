// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {RateFeed} from "../src/RateFeed.sol";
import {RateWriter} from "../src/RateWriter.sol";
import {RateReader} from "../src/RateReader.sol";

contract RateOracleTest is Test {
    RateFeed feed;
    RateWriter writer;
    address reporter;
    address stranger;

    function setUp() public {
        reporter = makeAddr("reporter");
        stranger = makeAddr("stranger");
        uint256 nonce = vm.getNonce(address(this));
        address predictedWriter = vm.computeCreateAddress(address(this), nonce + 1);
        feed = new RateFeed(predictedWriter, 3600);
        writer = new RateWriter(address(feed));
        writer.setReporter(reporter, true);
    }

    function testFreshRead() public {
        vm.prank(reporter);
        writer.publish(1e18);
        assertEq(feed.readFreshRate(), 1e18);
    }

    function testStaleRevert() public {
        vm.prank(reporter);
        writer.publish(1e18);
        vm.warp(block.timestamp + 3601);
        vm.expectRevert(abi.encodeWithSelector(RateFeed.StaleRate.selector, feed.updatedAt(), feed.maxAge()));
        feed.readFreshRate();
    }

    function testBoundaryTimestamp() public {
        vm.prank(reporter);
        writer.publish(1e18);
        vm.warp(block.timestamp + 3600);
        assertEq(feed.readFreshRate(), 1e18);
    }

    function testDeviationBounds() public {
        vm.prank(reporter);
        writer.publish(1e18);
        vm.prank(reporter);
        vm.expectRevert(abi.encodeWithSelector(RateWriter.DeviationTooLarge.selector, 1e18, 1.4e18));
        writer.publish(1.4e18);
    }

    function testUnauthorizedReporter() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(RateWriter.UnauthorizedReporter.selector, stranger));
        writer.publish(1e18);
    }

    function testZeroRate() public {
        vm.prank(reporter);
        vm.expectRevert(RateWriter.ZeroRate.selector);
        writer.publish(0);
    }

    function testMaxAgeBounds() public {
        vm.expectPartialRevert(RateFeed.InvalidMaxAge.selector);
        new RateFeed(address(writer), 30);
    }
}
