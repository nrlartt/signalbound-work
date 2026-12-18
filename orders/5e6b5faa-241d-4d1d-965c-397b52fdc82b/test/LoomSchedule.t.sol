import "forge-std/Test.sol";
import {LoomSchedule} from "../src/LoomSchedule.sol";

contract LoomScheduleTest is Test {
    LoomSchedule public loom;
    address public steward;
    address public weaver;
    address public other;

    function setUp() public {
        steward = makeAddr("steward");
        weaver = makeAddr("weaver");
        other = makeAddr("other");
        vm.prank(steward);
        loom = new LoomSchedule();
    }

    function test_register_and_book() public {
        vm.prank(steward);
        loom.registerLoom(1, 7);

        (bool exists, uint8 maxDays, address occupant, uint64 endsAt) = loom.loomOf(1);
        assertTrue(exists);
        assertEq(maxDays, 7);
        assertEq(occupant, address(0));
        assertEq(endsAt, 0);
        assertEq(loom.registeredCount(), 1);

        vm.prank(weaver);
        loom.book(1, 3);

        (exists, maxDays, occupant, endsAt) = loom.loomOf(1);
        assertTrue(exists);
        assertEq(maxDays, 7);
        assertEq(occupant, weaver);
        assertGt(endsAt, block.timestamp);
        assertLt(endsAt, block.timestamp + 4 days);
        assertTrue(loom.isFree(1) == false);
    }

    function test_busy_loom_reverts() public {
        vm.prank(steward);
        loom.registerLoom(2, 5);
        vm.prank(weaver);
        loom.book(2, 2);

        vm.expectRevert(LoomSchedule.LoomBusy.selector);
        vm.prank(other);
        loom.book(2, 1);
    }

    function test_duration_over_limit_reverts() public {
        vm.prank(steward);
        loom.registerLoom(3, 3);

        vm.expectRevert(LoomSchedule.BadDuration.selector);
        vm.prank(weaver);
        loom.book(3, 4);
    }

    function test_occupant_releases_early() public {
        vm.prank(steward);
        loom.registerLoom(4, 10);
        vm.prank(weaver);
        loom.book(4, 5);

        vm.expectEmit(true, true, false, true);
        emit LoomSchedule.Released(4, weaver);
        vm.prank(weaver);
        loom.release(4);

        (bool exists, uint8 maxDays, address occupant, uint64 endsAt) = loom.loomOf(4);
        assertTrue(exists);
        assertEq(maxDays, 10);
        assertEq(occupant, address(0));
        assertEq(endsAt, 0);
        assertTrue(loom.isFree(4));
    }

    function test_anyone_releases_after_expiry() public {
        vm.prank(steward);
        loom.registerLoom(5, 1);
        vm.prank(weaver);
        loom.book(5, 1);

        vm.warp(block.timestamp + 1 days);

        vm.expectEmit(true, true, false, true);
        emit LoomSchedule.Released(5, weaver);
        vm.prank(other);
        loom.release(5);

        assertTrue(loom.isFree(5));
    }

    function test_only_steward_registers() public {
        vm.prank(other);
        vm.expectRevert(LoomSchedule.NotSteward.selector);
        loom.registerLoom(6, 5);
    }

    function test_registered_count_view() public {
        assertEq(loom.registeredCount(), 0);

        vm.prank(steward);
        loom.registerLoom(7, 4);
        assertEq(loom.registeredCount(), 1);

        vm.prank(steward);
        loom.registerLoom(8, 9);
        assertEq(loom.registeredCount(), 2);
    }
}
