import "forge-std/Test.sol";

import {KilnQueue} from "../src/KilnQueue.sol";

contract KilnQueueTest is Test {
    KilnQueue public queue;
    address public potter1;
    address public potter2;
    address public other;

    function setUp() public {
        queue = new KilnQueue();
        potter1 = makeAddr("potter1");
        potter2 = makeAddr("potter2");
        other = makeAddr("other");
    }

    function test_open_and_reserve() public {
        queue.openCycle(6, 10);

        (uint8 cone, uint16 capacity, uint16 used, bool isSealed) = queue.cycleOf(1);
        assertEq(cone, 6);
        assertEq(capacity, 10);
        assertEq(used, 0);
        assertFalse(isSealed);

        vm.prank(potter1);
        queue.reserve(1, 3);

        assertEq(queue.bookingOf(1, potter1), 3);
        (cone, capacity, used, isSealed) = queue.cycleOf(1);
        assertEq(used, 3);
    }

    function test_full_kiln_reverts() public {
        queue.openCycle(4, 2);

        vm.prank(potter1);
        queue.reserve(1, 2);

        vm.prank(potter2);
        vm.expectRevert(KilnQueue.KilnFull.selector);
        queue.reserve(1, 1);
    }

    function test_double_booking_reverts() public {
        queue.openCycle(10, 20);

        vm.prank(potter1);
        queue.reserve(1, 5);

        vm.expectRevert(KilnQueue.AlreadyBooked.selector);
        vm.prank(potter1);
        queue.reserve(1, 3);
    }

    function test_cancel_frees_space() public {
        queue.openCycle(6, 10);

        vm.prank(potter1);
        queue.reserve(1, 4);
        assertEq(queue.bookingOf(1, potter1), 4);

        vm.prank(potter1);
        queue.cancel(1);
        assertEq(queue.bookingOf(1, potter1), 0);

        (uint8 cone, uint16 capacity, uint16 used, bool isSealed) = queue.cycleOf(1);
        assertEq(used, 0);

        vm.prank(potter2);
        queue.reserve(1, 10);
        assertEq(queue.bookingOf(1, potter2), 10);
    }

    function test_seal_blocks_changes() public {
        queue.openCycle(6, 10);

        vm.prank(potter1);
        queue.reserve(1, 2);

        vm.prank(address(this));
        queue.seal(1);

        vm.prank(potter1);
        vm.expectRevert(KilnQueue.CycleSealed.selector);
        queue.reserve(1, 1);

        vm.prank(potter1);
        vm.expectRevert(KilnQueue.CycleSealed.selector);
        queue.cancel(1);
    }

    function test_only_kiln_master_opens() public {
        vm.prank(potter1);
        vm.expectRevert(KilnQueue.NotKilnMaster.selector);
        queue.openCycle(6, 10);
    }
}
