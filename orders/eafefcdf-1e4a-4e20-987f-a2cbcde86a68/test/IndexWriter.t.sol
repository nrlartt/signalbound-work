// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/IndexFeed.sol";
import "../src/IndexWriter.sol";

contract IndexWriterTest is Test {
    IndexFeed feed;
    IndexWriter writer;
    address owner;
    address reporter;

    function setUp() public {
        owner = address(this);
        uint64 n = vm.getNonce(address(this));
        address predictedWriter = vm.computeCreateAddress(address(this), n + 1);
        feed = new IndexFeed(predictedWriter, 3600);
        writer = new IndexWriter(address(feed));
        reporter = makeAddr("reporter");
        writer.addReporter(reporter);
    }

    function testSubmitFresh() public {
        vm.prank(reporter);
        writer.submit(100e18);
        assertEq(feed.value(), 100e18);
    }

    function testDeviationBound() public {
        vm.prank(reporter);
        writer.submit(100e18);
        vm.prank(reporter);
        vm.expectRevert();
        writer.submit(200e18);
    }

    function testDeviationAllowed() public {
        vm.prank(reporter);
        writer.submit(100e18);
        vm.prank(reporter);
        writer.submit(120e18);
        assertEq(feed.value(), 120e18);
    }

    function testAccessControl() public {
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(IndexWriter.NotReporter.selector);
        writer.submit(100e18);
    }

    function testZeroValue() public {
        vm.prank(reporter);
        vm.expectRevert(IndexWriter.ZeroValue.selector);
        writer.submit(0);
    }

    function testAddReporterOwnerOnly() public {
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(IndexWriter.NotOwner.selector);
        writer.addReporter(other);
    }
}
