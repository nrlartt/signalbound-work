// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/IndexFeed.sol";
import "../src/IndexWriter.sol";

contract IndexFeedTest is Test {
    IndexFeed feed;
    address writer = address(0x1);

    function setUp() public {
        feed = new IndexFeed(writer, 3600);
    }

    function testFreshRead() public {
        vm.prank(writer);
        feed.update(100e18, 1);
        assertEq(feed.getLatestFreshValue(), 100e18);
    }

    function testStaleRevert() public {
        vm.prank(writer);
        feed.update(100e18, 1);
        uint256 updatedAt = block.timestamp;
        vm.warp(updatedAt + 3601);
        vm.expectRevert(abi.encodeWithSelector(IndexFeed.StaleReading.selector, updatedAt, 3600));
        feed.getLatestFreshValue();
    }

    function testEdgeTimestamp() public {
        vm.prank(writer);
        feed.update(100e18, 1);
        vm.warp(block.timestamp + 3600);
        assertEq(feed.getLatestFreshValue(), 100e18);
    }

    function testMaxAgeBounds() public {
        vm.expectRevert();
        new IndexFeed(writer, 30);
        vm.expectRevert();
        new IndexFeed(writer, 100000);
    }

    function testUnauthorizedWrite() public {
        vm.expectRevert(IndexFeed.OnlyWriter.selector);
        feed.update(100e18, 1);
    }

    function testUnsetFeed() public {
        IndexFeed f2 = new IndexFeed(writer, 3600);
        vm.warp(block.timestamp + 3601);
        vm.expectRevert(abi.encodeWithSelector(IndexFeed.StaleReading.selector, 0, 3600));
        f2.getLatestFreshValue();
    }
}
