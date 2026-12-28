// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/TideMillSluiceLog.sol";

contract TideMillSluiceLogTest is Test {
    TideMillSluiceLog public tideLog;

    address public keeper;
    address public other;

    function setUp() public {
        keeper = makeAddr("keeper");
        other = makeAddr("other");
        vm.prank(keeper);
        tideLog = new TideMillSluiceLog();
    }

    function test_ConstructorSetsMillKeeper() public view {
        assertEq(tideLog.millKeeper(), keeper);
    }

    function test_LogSluiceOpRecordsValidOperation() public {
        vm.warp(1_700_000_000);
        vm.prank(keeper);
        tideLog.logSluiceOp(2, 300, 500, 1);

        assertEq(tideLog.opCount(), 1);

        TideMillSluiceLog.SluiceOp memory op = tideLog.getOp(0);
        assertEq(op.sluiceId, 2);
        assertEq(op.pondLevelCm, 300);
        assertEq(op.tideLevelCm, 500);
        assertEq(op.operationCode, 1);
        assertEq(op.keeper, keeper);
        assertEq(op.operatedAt, 1_700_000_000);
    }

    function test_LogSluiceOpEmitsEvent() public {
        vm.prank(keeper);
        vm.expectEmit(true, true, false, true);
        emit TideMillSluiceLog.SluiceOpLogged(0, 3, 2);
        tideLog.logSluiceOp(3, 100, 200, 2);
    }

    function test_RevertWhenSluiceIdIsZero() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.InvalidSluiceId.selector, uint8(0)));
        tideLog.logSluiceOp(0, 100, 200, 1);
    }

    function test_RevertWhenSluiceIdIsTooHigh() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.InvalidSluiceId.selector, uint8(5)));
        tideLog.logSluiceOp(5, 100, 200, 1);
    }

    function test_RevertWhenPondLevelTooHigh() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.PondLevelTooHigh.selector, uint16(451)));
        tideLog.logSluiceOp(1, 451, 200, 1);
    }

    function test_RevertWhenTideLevelTooHigh() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.TideLevelTooHigh.selector, uint16(701)));
        tideLog.logSluiceOp(1, 100, 701, 1);
    }

    function test_RevertWhenOperationCodeInvalid() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.InvalidOperationCode.selector, uint8(0)));
        tideLog.logSluiceOp(1, 100, 200, 0);

        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.InvalidOperationCode.selector, uint8(4)));
        tideLog.logSluiceOp(1, 100, 200, 4);
    }

    function test_OpsForSluiceReturnsOnlyMatchingOps() public {
        _logAsKeeper(1, 100, 100, 1);
        _logAsKeeper(2, 200, 200, 2);
        _logAsKeeper(1, 150, 150, 3);
        _logAsKeeper(3, 300, 300, 1);
        _logAsKeeper(1, 120, 120, 2);

        TideMillSluiceLog.SluiceOp[] memory sluice1Ops = tideLog.opsForSluice(1);
        TideMillSluiceLog.SluiceOp[] memory sluice2Ops = tideLog.opsForSluice(2);
        TideMillSluiceLog.SluiceOp[] memory sluice3Ops = tideLog.opsForSluice(3);
        TideMillSluiceLog.SluiceOp[] memory sluice4Ops = tideLog.opsForSluice(4);

        assertEq(sluice1Ops.length, 3);
        assertEq(sluice2Ops.length, 1);
        assertEq(sluice3Ops.length, 1);
        assertEq(sluice4Ops.length, 0);

        assertEq(sluice1Ops[0].pondLevelCm, 100);
        assertEq(sluice1Ops[1].pondLevelCm, 150);
        assertEq(sluice1Ops[2].pondLevelCm, 120);
        assertEq(sluice1Ops[0].operationCode, 1);
        assertEq(sluice1Ops[1].operationCode, 3);
        assertEq(sluice1Ops[2].operationCode, 2);
        assertEq(sluice2Ops[0].operationCode, 2);
        assertEq(sluice3Ops[0].sluiceId, 3);
    }

    function test_RevertWhenCallerNotMillKeeper() public {
        vm.prank(other);
        vm.expectRevert(TideMillSluiceLog.OnlyMillKeeper.selector);
        tideLog.logSluiceOp(1, 100, 200, 1);
    }

    function test_GetOpRevertsOnInvalidIndex() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TideMillSluiceLog.IndexOutOfBounds.selector, uint256(0)));
        tideLog.getOp(0);
    }

    function test_AcceptsBoundaryValues() public {
        vm.startPrank(keeper);
        tideLog.logSluiceOp(1, 0, 0, 1);
        tideLog.logSluiceOp(4, 450, 700, 3);
        vm.stopPrank();

        assertEq(tideLog.opCount(), 2);

        TideMillSluiceLog.SluiceOp memory firstOp = tideLog.getOp(0);
        TideMillSluiceLog.SluiceOp memory secondOp = tideLog.getOp(1);

        assertEq(firstOp.sluiceId, 1);
        assertEq(firstOp.pondLevelCm, 0);
        assertEq(firstOp.tideLevelCm, 0);
        assertEq(firstOp.operationCode, 1);

        assertEq(secondOp.sluiceId, 4);
        assertEq(secondOp.pondLevelCm, 450);
        assertEq(secondOp.tideLevelCm, 700);
        assertEq(secondOp.operationCode, 3);
    }

    function _logAsKeeper(
        uint8 sluiceId,
        uint16 pondLevelCm,
        uint16 tideLevelCm,
        uint8 operationCode
    ) internal {
        vm.prank(keeper);
        tideLog.logSluiceOp(sluiceId, pondLevelCm, tideLevelCm, operationCode);
    }
}
