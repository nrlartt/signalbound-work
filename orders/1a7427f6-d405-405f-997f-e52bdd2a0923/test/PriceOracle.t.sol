// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {PriceStore} from "../src/PriceStore.sol";
import {PriceWriter} from "../src/PriceWriter.sol";
import {PriceReader} from "../src/PriceReader.sol";

contract MockWriter {
    function writeTo(PriceStore store, uint256 newPrice, uint256 newRoundId) external {
        store.write(newPrice, newRoundId);
    }
}

contract PriceOracleTest is Test {
    PriceStore public store;
    PriceWriter public writer;
    MockWriter public mockWriter;

    address public reporter;
    address public otherUser;

    function setUp() public {
        reporter = makeAddr("reporter");
        otherUser = makeAddr("otherUser");

        // Deploy store with this test contract as the initial writer so we can link the real writer.
        store = new PriceStore(3600, address(this));
        writer = new PriceWriter(address(store));
        store.setWriter(address(writer));
        writer.addReporter(reporter);

        // A separate mock writer proves the writer is a constructor argument and can be mocked.
        mockWriter = new MockWriter();
    }

    function testFreshRead() public {
        vm.prank(reporter);
        writer.submit(100e18);

        uint256 price = store.readFreshPrice();
        assertEq(price, 100e18);
        assertEq(store.roundId(), 1);
        assertEq(store.updatedAt(), block.timestamp);
    }

    function testReaderFreshPrice() public {
        vm.prank(reporter);
        writer.submit(100e18);

        uint256 price = PriceReader.readFreshPrice(store);
        assertEq(price, 100e18);
    }

    function testStaleRevert() public {
        vm.prank(reporter);
        writer.submit(100e18);

        uint256 lastUpdated = store.updatedAt();
        uint256 heartbeat = store.maxAge();
        vm.warp(block.timestamp + heartbeat + 1);

        vm.expectRevert(abi.encodeWithSelector(PriceStore.StalePrice.selector, lastUpdated, heartbeat));
        store.readFreshPrice();
    }

    function testReaderStaleRevert() public {
        vm.prank(reporter);
        writer.submit(100e18);

        uint256 lastUpdated = store.updatedAt();
        uint256 heartbeat = store.maxAge();
        vm.warp(block.timestamp + heartbeat + 1);

        vm.expectRevert(abi.encodeWithSelector(PriceStore.StalePrice.selector, lastUpdated, heartbeat));
        PriceReader.readFreshPrice(store);
    }

    function testUnsetFeedRevertsAsStale() public {
        PriceStore freshStore = new PriceStore(3600, address(mockWriter));

        vm.warp(block.timestamp + freshStore.maxAge() + 1);
        vm.expectRevert(abi.encodeWithSelector(PriceStore.StalePrice.selector, uint256(0), uint256(3600)));
        freshStore.readFreshPrice();
    }

    function testReaderUnsetFeedRevertsAsStale() public {
        PriceStore freshStore = new PriceStore(3600, address(mockWriter));

        vm.warp(block.timestamp + freshStore.maxAge() + 1);
        vm.expectRevert(abi.encodeWithSelector(PriceStore.StalePrice.selector, uint256(0), uint256(3600)));
        PriceReader.readFreshPrice(freshStore);
    }

    function testDeviationBoundRevertsAboveTwentyPercent() public {
        vm.prank(reporter);
        writer.submit(100e18);

        vm.prank(reporter);
        vm.expectRevert(
            abi.encodeWithSelector(PriceWriter.DeviationTooLarge.selector, 100e18, 121e18, uint256(2000))
        );
        writer.submit(121e18);
    }

    function testDeviationBoundAllowsExactlyTwentyPercent() public {
        vm.prank(reporter);
        writer.submit(100e18);

        vm.prank(reporter);
        writer.submit(120e18);
        assertEq(store.price(), 120e18);

        vm.prank(reporter);
        writer.submit(96e18);
        assertEq(store.price(), 96e18);
    }

    function testAccessControlRejectsNonReporter() public {
        vm.prank(otherUser);
        vm.expectRevert(abi.encodeWithSelector(PriceWriter.NotReporter.selector, otherUser));
        writer.submit(100e18);
    }

    function testOwnerCanManageReporters() public {
        address newReporter = makeAddr("newReporter");
        writer.addReporter(newReporter);

        vm.prank(newReporter);
        writer.submit(1e18);
        assertEq(store.price(), 1e18);

        writer.removeReporter(newReporter);
        vm.prank(newReporter);
        vm.expectRevert(abi.encodeWithSelector(PriceWriter.NotReporter.selector, newReporter));
        writer.submit(2e18);
    }

    function testOnlyOwnerCanAddReporter() public {
        vm.prank(otherUser);
        vm.expectRevert(abi.encodeWithSelector(PriceWriter.NotOwner.selector, otherUser));
        writer.addReporter(otherUser);
    }

    function testEdgeTimestampExactlyAtMaxAgeIsFresh() public {
        vm.prank(reporter);
        writer.submit(100e18);

        vm.warp(block.timestamp + store.maxAge());
        assertEq(store.readFreshPrice(), 100e18);
    }

    function testMaxAgeBoundsOnConstructor() public {
        vm.expectRevert(abi.encodeWithSelector(PriceStore.InvalidMaxAge.selector, uint256(60), uint256(86400)));
        new PriceStore(59, address(mockWriter));

        vm.expectRevert(abi.encodeWithSelector(PriceStore.InvalidMaxAge.selector, uint256(60), uint256(86400)));
        new PriceStore(86401, address(mockWriter));

        PriceStore minStore = new PriceStore(60, address(mockWriter));
        assertEq(minStore.maxAge(), 60);

        PriceStore maxStore = new PriceStore(86400, address(mockWriter));
        assertEq(maxStore.maxAge(), 86400);
    }

    function testZeroPriceRejected() public {
        vm.prank(reporter);
        vm.expectRevert(PriceWriter.ZeroPrice.selector);
        writer.submit(0);
    }

    function testUnauthorizedStoreWriteReverts() public {
        PriceStore protectedStore = new PriceStore(3600, address(mockWriter));

        vm.prank(otherUser);
        vm.expectRevert(abi.encodeWithSelector(PriceStore.UnauthorizedWriter.selector, otherUser));
        protectedStore.write(1e18, 1);
    }

    function testMockWriterConstructorArgCanWrite() public {
        PriceStore mockStore = new PriceStore(3600, address(mockWriter));
        mockWriter.writeTo(mockStore, 55e18, 1);

        assertEq(mockStore.price(), 55e18);
        assertEq(mockStore.roundId(), 1);
        assertEq(mockStore.writer(), address(mockWriter));
    }
}
