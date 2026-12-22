import "forge-std/Test.sol";
import {ExtractorSlot} from "../src/ExtractorSlot.sol";

contract ExtractorSlotTest is Test {
    ExtractorSlot public slot;

    function setUp() public {
        slot = new ExtractorSlot();
    }

    function test_register_and_book() public {
        vm.prank(slot.yardWarden());
        slot.registerExtractor(3, 12);

        (bool exists, uint16 maxFrames, address keeper, uint16 frameCount) = slot.unitOf(3);
        assertTrue(exists);
        assertEq(maxFrames, 12);
        assertEq(keeper, address(0));
        assertEq(frameCount, 0);
        assertEq(slot.totalUnits(), 1);

        vm.prank(makeAddr("beekeeper"));
        slot.bookExtractor(3, 7);

        (exists, maxFrames, keeper, frameCount) = slot.unitOf(3);
        assertTrue(exists);
        assertEq(maxFrames, 12);
        assertEq(keeper, makeAddr("beekeeper"));
        assertEq(frameCount, 7);
        assertEq(slot.freeUnitCount(), 0);
    }

    function test_over_capacity_reverts() public {
        vm.prank(slot.yardWarden());
        slot.registerExtractor(1, 4);

        vm.prank(makeAddr("beekeeper"));
        vm.expectRevert(ExtractorSlot.TooManyFrames.selector);
        slot.bookExtractor(1, 5);
    }

    function test_busy_unit_reverts() public {
        vm.prank(slot.yardWarden());
        slot.registerExtractor(2, 10);
        vm.prank(makeAddr("beekeeper"));
        slot.bookExtractor(2, 5);

        vm.prank(makeAddr("stranger"));
        vm.expectRevert(ExtractorSlot.UnitBusy.selector);
        slot.bookExtractor(2, 3);
    }

    function test_keeper_releases() public {
        vm.prank(slot.yardWarden());
        slot.registerExtractor(4, 8);
        vm.prank(makeAddr("beekeeper"));
        slot.bookExtractor(4, 6);

        vm.prank(makeAddr("beekeeper"));
        slot.releaseExtractor(4);

        (bool exists, uint16 maxFrames, address keeper, uint16 frameCount) = slot.unitOf(4);
        assertTrue(exists);
        assertEq(maxFrames, 8);
        assertEq(keeper, address(0));
        assertEq(frameCount, 0);
        assertEq(slot.freeUnitCount(), 1);
    }

    function test_warden_clears() public {
        vm.prank(slot.yardWarden());
        slot.registerExtractor(5, 15);
        vm.prank(makeAddr("beekeeper"));
        slot.bookExtractor(5, 10);

        vm.prank(slot.yardWarden());
        slot.releaseExtractor(5);

        (bool exists, uint16 maxFrames, address keeper, uint16 frameCount) = slot.unitOf(5);
        assertTrue(exists);
        assertEq(maxFrames, 15);
        assertEq(keeper, address(0));
        assertEq(frameCount, 0);
        assertEq(slot.freeUnitCount(), 1);
    }

    function test_stranger_cannot_register() public {
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(ExtractorSlot.NotYardWarden.selector);
        slot.registerExtractor(1, 10);
    }
}