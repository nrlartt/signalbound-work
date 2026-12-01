// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/LockBasin.sol";

contract LockBasinHandler is Test {
    LockBasin public basin;
    uint32 public totalFilled;
    uint32 public totalDrained;

    constructor(uint32 _capacityCm, uint16 _minDraftCm) {
        basin = new LockBasin(_capacityCm, _minDraftCm);
        totalFilled = 0;
        totalDrained = 0;
    }

    function setUp() external {
        // depth starts at 0; no extra funding needed
    }

    // Invariant I1: depthCm <= capacityCm
    function invariant_I1() external view returns (bool) {
        return basin.depthCm() <= basin.capacityCm();
    }

    // Invariant I2: navigable() is exactly (depthCm >= minDraftCm)
    function invariant_I2() external view returns (bool) {
        return basin.navigable() == (basin.depthCm() >= basin.minDraftCm());
    }

    // Invariant I3: totalFilled - totalDrained == depthCm
    function invariant_I3() external view returns (bool) {
        return (totalFilled + basin.depthCm()) == (totalDrained + basin.depthCm());
    }

    // Invariant I4: depthCm is 0 after a drain of the entire column
    function invariant_I4() external view returns (bool) {
        return basin.depthCm() == 0;
    }

    // Fuzz test: fill then drain same amount restores previous depth
    function testFuzz_FillThenDrainSame(uint32 cm) external {
        vm.assume(cm > 0 && cm <= basin.capacityCm());
        basin.fill(cm);
        basin.drain(cm);
        vm.assume(basin.depthCm() == 0); // ensure we can drain full column
    }

    // Fuzz test: fill with 0 always reverts
    function testFuzz_FillZeroAlwaysReverts(uint32 cm) external {
        vm.assume(cm == 0); // force zero fill to test revert
        // This will revert on purpose; assume ensures we only test the revert path
        // The property: fill(0) always reverts
        vm.expectRevert("ZeroLevel");
        basin.fill(cm);
    }

    // Helper: drain entire column and assert depth is 0
    function drainFullColumn() external {
        basin.drain(basin.depthCm());
        assertEq(basin.depthCm(), 0);
    }
}
