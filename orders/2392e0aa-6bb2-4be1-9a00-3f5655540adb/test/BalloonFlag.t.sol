// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/BalloonFlag.sol";

contract BalloonFlagTest is Test {
    BalloonFlag internal flag;
    address internal operator;
    address internal other;

    function setUp() public {
        operator = makeAddr("operator");
        other = makeAddr("other");
        vm.prank(operator);
        flag = new BalloonFlag();
    }

    function testInitialState() public {
        assertEq(flag.operator(), operator);
        assertFalse(flag.flying());
        assertEq(flag.changes(), 0);
    }

    function testOperatorCanSetFlying() public {
        vm.prank(operator);
        vm.expectEmit(true, false, false, true);
        emit BalloonFlag.FlagChanged(true);
        flag.setFlying(true);

        assertTrue(flag.flying());
        assertEq(flag.changes(), 1);
    }

    function testActualChangeIncrementsCounter() public {
        vm.startPrank(operator);
        flag.setFlying(true);
        flag.setFlying(false);
        vm.stopPrank();

        assertFalse(flag.flying());
        assertEq(flag.changes(), 2);
    }

    function testSameValueDoesNotChangeOrEmit() public {
        vm.prank(operator);
        flag.setFlying(false);

        assertFalse(flag.flying());
        assertEq(flag.changes(), 0);
    }

    function testNonOperatorReverts() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(BalloonFlag.NotOperator.selector, other));
        flag.setFlying(true);
    }

    function testRejectsDirectEth() public {
        vm.deal(other, 1 ether);
        (bool ok, ) = payable(address(flag)).call{value: 1 ether}(new bytes(0));
        assertFalse(ok);
    }
}
