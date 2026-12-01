// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/GateLog.sol";

contract GateLogTest is Test {
    GateLog public gl;
    address public warden = address(0x1234);
    address public keeper = address(0x5678);
    bytes32 public constant GATE_NAME = "alpha";

    function setUp() public {
        gl = new GateLog(warden);
    }

    function test_add_and_open() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 24);
        assertEq(gate, 1);

        vm.prank(keeper);
        gl.openGate(gate);

        assertEq(gl.lastOpened(gate), block.timestamp);
        assertEq(gl.openCount(gate), 1);
        assertEq(gl.openedBy(gate), keeper);
    }

    function test_name_taken() public {
        vm.prank(warden);
        gl.addGate(GATE_NAME, 24);
        vm.expectRevert(abi.encodeWithSelector(GateLog.NameTaken.selector, GATE_NAME));
        vm.prank(warden);
        gl.addGate(GATE_NAME, 12);
    }

    function test_bad_interval() public {
        vm.prank(warden);
        vm.expectRevert(abi.encodeWithSelector(GateLog.BadInterval.selector, 0));
        gl.addGate(bytes32("zero"), 0);

        vm.prank(warden);
        vm.expectRevert(abi.encodeWithSelector(GateLog.BadInterval.selector, 241));
        gl.addGate(bytes32("too-many"), 241);
    }

    function test_too_soon_reports_next() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 24);

        vm.prank(keeper);
        gl.openGate(gate);
        uint256 firstOpened = gl.lastOpened(gate);

        vm.warp(firstOpened + 1 hours);
        vm.expectRevert(abi.encodeWithSelector(GateLog.TooSoon.selector, firstOpened + 24 hours));
        vm.prank(keeper);
        gl.openGate(gate);
    }

    function test_closed_gate() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 24);
        vm.prank(keeper);
        gl.openGate(gate);

        vm.prank(warden);
        gl.closeOut(gate);

        vm.expectRevert(abi.encodeWithSelector(GateLog.Closed.selector, gate));
        vm.prank(keeper);
        gl.openGate(gate);
    }

    function test_only_warden_closes() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 24);

        vm.expectRevert(abi.encodeWithSelector(GateLog.NotWarden.selector));
        vm.prank(keeper);
        gl.closeOut(gate);
    }

    function test_idle_after_triple_interval() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 10);

        assertFalse(gl.idleTooLong(gate));

        vm.prank(keeper);
        gl.openGate(gate);
        uint256 openedAt = gl.lastOpened(gate);

        assertFalse(gl.idleTooLong(gate));

        vm.warp(openedAt + 30 hours + 1 seconds);
        assertTrue(gl.idleTooLong(gate));
    }

    function test_unknown_gate() public {
        vm.expectRevert(abi.encodeWithSelector(GateLog.UnknownGate.selector, 999));
        gl.openGate(999);
    }

    function test_first_open_always_allowed() public {
        vm.prank(warden);
        uint256 gate = gl.addGate(GATE_NAME, 240);

        vm.prank(keeper);
        gl.openGate(gate);
        assertEq(gl.openCount(gate), 1);
    }
}