// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/DomeShowLedger.sol";

contract DomeShowLedgerTest is Test {
    DomeShowLedger ledger;

    function setUp() public {
        ledger = new DomeShowLedger();
    }

    function testValidShow() public {
        vm.expectEmit(true, true, false, true);
        emit DomeShowLedger.ShowLogged(0, bytes8("ABC"), 100);
        ledger.logShow(bytes8("ABC"), 100, 60);
        assertEq(ledger.showCount(), 1);
        DomeShowLedger.Show memory s = ledger.getShow(0);
        assertEq(s.showCode, bytes8("ABC"));
        assertEq(s.audienceCount, 100);
        assertEq(s.durationMin, 60);
        assertEq(s.presenter, address(this));
    }

    function testZeroShowCodeReverts() public {
        vm.expectRevert(DomeShowLedger.ZeroShowCode.selector);
        ledger.logShow(bytes8(0), 100, 60);
    }

    function testTooManyVisitorsReverts() public {
        vm.expectRevert(DomeShowLedger.TooManyVisitors.selector);
        ledger.logShow(bytes8("ABC"), 601, 60);
    }

    function testShortDurationReverts() public {
        vm.expectRevert(DomeShowLedger.InvalidDuration.selector);
        ledger.logShow(bytes8("ABC"), 100, 19);
    }

    function testLongDurationReverts() public {
        vm.expectRevert(DomeShowLedger.InvalidDuration.selector);
        ledger.logShow(bytes8("ABC"), 100, 181);
    }
}
