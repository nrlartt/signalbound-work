// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/ValueFeed.sol";
import "../src/ValueWriter.sol";
import "../src/ValueReader.sol";

contract ValueOracleTest is Test {
    ValueFeed feed;
    ValueWriter writer;
    ValueReader reader;
    address reporter = address(0x123);

    function setUp() public {
        uint64 nonce = vm.getNonce(address(this));
        address writerAddr = vm.computeCreateAddress(address(this), nonce + 1);
        feed = new ValueFeed(3600, writerAddr);
        writer = new ValueWriter(address(feed));
        reader = new ValueReader(address(feed));
        writer.addReporter(reporter);
    }

    function testFreshRead() public {
        vm.prank(reporter);
        writer.submitValue(1e18);
        assertEq(reader.readFreshValue(), 1e18);
    }

    function testStaleRevert() public {
        vm.prank(reporter);
        writer.submitValue(1e18);
        vm.warp(block.timestamp + 3601);
        vm.expectRevert(abi.encodeWithSelector(ValueReader.StaleValue.selector, block.timestamp - 3601, 3600));
        reader.readFreshValue();
    }

    function testDeviationBounds() public {
        vm.prank(reporter);
        writer.submitValue(1e18);
        vm.prank(reporter);
        vm.expectRevert();
        writer.submitValue(2e18);
    }

    function testAccessControl() public {
        vm.prank(address(0x999));
        vm.expectRevert();
        writer.submitValue(1e18);
    }

    function testEdgeTimestamp() public {
        vm.prank(reporter);
        writer.submitValue(1e18);
        vm.warp(block.timestamp + 3600);
        assertEq(reader.readFreshValue(), 1e18);
    }
}
