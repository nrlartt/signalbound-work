// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "./MockReporter.sol";
import "./MockArbiter.sol";
import "../src/OutcomeOracle.sol";
import "../src/Settlement.sol";

contract OracleTest is Test {
    OutcomeOracle public oracle;
    Settlement public settlement;
    address public reporter = address(0x1111);
    address public arbiter = address(0x2222);
    address public other = address(0x3333);
    bytes32 public constant QUESTION = bytes32(uint256(1));
    bytes32 public constant ZERO_QUESTION = bytes32(0);
    uint32 public constant WINDOW = 3600;

    function setUp() public {
        oracle = new OutcomeOracle(reporter, arbiter, WINDOW);
        settlement = new Settlement(oracle);
    }

    function test_ReporterProposes() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        assertTrue(oracle.proposedOutcome(QUESTION), "outcome should be true");
        assertEq(uint64(oracle.proposedAt(QUESTION)), uint64(block.timestamp), "proposedAt should be set");
        assertTrue(oracle.proposed(QUESTION), "proposed flag should be set");
    }

    function test_NonReporterReverts() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.NotReporter.selector));
        oracle.propose(QUESTION, true);
    }

    function test_DoubleProposeReverts() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.prank(reporter);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.AlreadyProposed.selector));
        oracle.propose(QUESTION, false);
    }

    function test_ArbiterOverturnsInWindow() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.prank(arbiter);
        oracle.overturn(QUESTION);
        assertFalse(oracle.proposedOutcome(QUESTION), "outcome should be flipped");
        assertTrue(oracle.overturned(QUESTION), "overturned flag should be set");
    }

    function test_OverturnAfterWindowReverts() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.warp(block.timestamp + WINDOW + 1);
        vm.prank(arbiter);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.WindowClosed.selector));
        oracle.overturn(QUESTION);
    }

    function test_OverturnTwiceReverts() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.prank(arbiter);
        oracle.overturn(QUESTION);
        vm.prank(arbiter);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.AlreadyOverturned.selector));
        oracle.overturn(QUESTION);
    }

    function test_FinalOutcomeRevertsBeforeWindow() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.NotFinal.selector, uint64(oracle.proposedAt(QUESTION)) + WINDOW));
        oracle.finalOutcome(QUESTION);
    }

    function test_SettleAfterWindow() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.warp(block.timestamp + WINDOW + 1);
        bool result = settlement.settle(QUESTION);
        assertTrue(result, "settled outcome should be true");
        assertTrue(settlement.settled(QUESTION), "settled flag should be set");
    }

    function test_SettleTwiceReverts() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.warp(block.timestamp + WINDOW + 1);
        settlement.settle(QUESTION);
        vm.expectRevert(abi.encodeWithSelector(Settlement.AlreadySettled.selector));
        settlement.settle(QUESTION);
    }

    function test_ZeroAddressOracleReverts() public {
        vm.expectRevert(abi.encodeWithSelector(Settlement.OracleZeroAddress.selector));
        new Settlement(OutcomeOracle(address(0)));
    }

    function test_SettleNeverProposedReverts() public {
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.NotProposed.selector));
        settlement.settle(bytes32(uint256(999)));
    }

    function test_FinalOutcomeAfterWindowReturnsOverturned() public {
        vm.prank(reporter);
        oracle.propose(QUESTION, true);
        vm.prank(arbiter);
        oracle.overturn(QUESTION);
        vm.warp(block.timestamp + WINDOW + 1);
        assertFalse(oracle.finalOutcome(QUESTION), "final outcome should be the overturned value");
    }

    function test_OverturnNeverProposedRevertsNotProposed() public {
        vm.prank(arbiter);
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.NotProposed.selector));
        oracle.overturn(bytes32(uint256(777)));
    }

    function test_ZeroAddressReporterReverts() public {
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.ZeroAddress.selector));
        new OutcomeOracle(address(0), arbiter, WINDOW);
    }

    function test_ZeroAddressArbiterReverts() public {
        vm.expectRevert(abi.encodeWithSelector(OutcomeOracle.ZeroAddress.selector));
        new OutcomeOracle(reporter, address(0), WINDOW);
    }
}