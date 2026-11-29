// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SyrupStore.sol";

contract SyrupStoreInvariantTest is Test {
    SyrupStore public store;
    uint32 public ghostTotalFilled;

    function setUp() public {
        store = new SyrupStore(1000);
        ghostTotalFilled = 0;
    }

    function testFuzz_Invariants(uint32 capacity, uint32 fillAmount, uint8 hive, uint32 feedAmount) public {
        capacity = uint32(bound(capacity, 1, 1000));
        fillAmount = uint32(bound(fillAmount, 1, 1000));
        feedAmount = uint32(bound(feedAmount, 1, 1000));
        hive = uint8(bound(uint256(hive), 1, 7));

        store = new SyrupStore(capacity);
        ghostTotalFilled = 0;

        if (fillAmount <= capacity - store.stock()) {
            store.fill(fillAmount);
            ghostTotalFilled = uint32(ghostTotalFilled + fillAmount);
        }

        if (feedAmount <= store.stock()) {
            store.feed(hive, feedAmount);
        }

        assert(store.stock() <= store.capacity());
        assert(store.stock() + store.totalFed() == ghostTotalFilled);

        uint32 sum = 0;
        for (uint8 i = 1; i <= 7; i++) {
            sum += store.fedTo(i);
        }
        assert(store.totalFed() == sum);
        assert(store.fedTo(0) == 0);
        assert(store.fedTo(8) == 0);
    }

    function testFuzz_FillThenFeedSameAmountLeavesStockUnchanged(uint32 amount, uint8 hive) public {
        amount = uint32(bound(amount, 1, 1000));
        hive = uint8(bound(uint256(hive), 1, 7));

        store = new SyrupStore(2000);

        if (amount <= 1000) {
            store.fill(amount);
            uint32 before = store.stock();
            store.feed(hive, amount);
            assert(store.stock() == before - amount);
        }
    }

    function testFuzz_FeedingMoreThanStockRevertsShort(uint32 amount, uint8 hive) public {
        amount = uint32(bound(amount, 1, 1000));
        hive = uint8(bound(uint256(hive), 1, 7));

        store = new SyrupStore(2000);
        store.fill(10);

        vm.expectRevert(SyrupStore.Short.selector);
        store.feed(hive, amount + 10);
    }
}