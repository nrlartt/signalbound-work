// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/OrganTuningJournal.sol";

contract OrganTuningJournalTest is Test {
    OrganTuningJournal journal;
    address master;
    address tuner;
    address other;

    function setUp() public {
        master = address(this);
        journal = new OrganTuningJournal();
        tuner = makeAddr("tuner");
        other = makeAddr("other");
        journal.licenseTuner(tuner);
    }

    function testFullLifecycle() public {
        vm.prank(tuner);
        uint256 sid = journal.openSession(bytes32("Principal"), 1);
        vm.prank(tuner);
        journal.addMeasurement(sid, 60, 10, 2);
        vm.prank(tuner);
        journal.closeSession(sid);
        (,,,,bool sat,) = journal.getSession(sid);
        assertTrue(sat);
    }

    function testDuplicateNote() public {
        vm.prank(tuner);
        uint256 sid = journal.openSession(bytes32("Flute"), 2);
        vm.prank(tuner);
        journal.addMeasurement(sid, 60, 5, 1);
        vm.prank(tuner);
        vm.expectRevert(OrganTuningJournal.DuplicateNote.selector);
        journal.addMeasurement(sid, 60, 5, 1);
    }

    function testUnlicensed() public {
        vm.prank(other);
        vm.expectRevert(OrganTuningJournal.NotLicensed.selector);
        journal.openSession(bytes32("Trumpet"), 3);
    }

    function testDifferentTuner() public {
        vm.prank(tuner);
        uint256 sid = journal.openSession(bytes32("Principal"), 1);
        vm.prank(other);
        vm.expectRevert(OrganTuningJournal.NotSessionTuner.selector);
        journal.closeSession(sid);
    }

    function testEmptyClose() public {
        vm.prank(tuner);
        uint256 sid = journal.openSession(bytes32("Principal"), 1);
        vm.prank(tuner);
        vm.expectRevert(OrganTuningJournal.EmptySession.selector);
        journal.closeSession(sid);
    }

    function testSatisfactoryThreshold() public {
        vm.prank(tuner);
        uint256 sid = journal.openSession(bytes32("Principal"), 1);
        vm.prank(tuner);
        journal.addMeasurement(sid, 60, 10, 6);
        vm.prank(tuner);
        journal.closeSession(sid);
        (,,,,bool sat,) = journal.getSession(sid);
        assertFalse(sat);
    }
}
