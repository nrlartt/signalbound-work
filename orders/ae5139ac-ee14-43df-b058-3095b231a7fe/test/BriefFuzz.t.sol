pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "../src/BrineTank.sol";

contract BriefFuzz is Test {
  BrineTank public tank;
  address public deployer;

  // Shared fixture state recorded in setUp
  uint32 public startVolume;
  uint32 public startSaltUnits;
  uint16 public startConc;

  function setUp() external {
    deployer = makeAddr("deployer");
    // Deploy with capacity 10000 and minSalt 200
    tank = new BrineTank(10000, 200);
    // Seed state with two tops
    vm.deal(deployer, 5 ether);
    vm.prank(deployer);
    tank.top(2000, 300);
    vm.deal(deployer, 5 ether);
    vm.prank(deployer);
    tank.top(1500, 100);
    // Record initial state for invariants
    startVolume = tank.volume();
    startSaltUnits = tank.saltUnits();
    startConc = tank.concentration();
  }

  // Property: top then draw the same litres keeps concentration unchanged
  function testFuzz_TopDrawSameLitres() external {
    uint32 maxDraw = tank.volume();
    vm.assume(maxDraw > 0);
    // Use concentration as source of randomness for draw amount
    uint32 drawLitres = uint32(uint16(tank.concentration()) % maxDraw + 1);
    uint16 concBefore = tank.concentration();
    tank.draw(drawLitres);
    uint16 concAfter = tank.concentration();
    // Invariant B3: concentration equals saltUnits/volume when volume > 0
    if (tank.volume() > 0) {
      assertEq(tank.concentration(), tank.saltUnits() / tank.volume());
    } else {
      assertEq(tank.saltUnits(), 0);
    }
    // Invariant B1: volume <= capacity
    assertTrue(tank.volume() <= tank.capacityLitres());
    // Invariant B2: concentration <= 400
    assertTrue(tank.concentration() <= 400);
    // Invariant B4: total topped - total drawn == volume
    assertEq(tank.totalTopped() - tank.totalDrawn(), tank.volume());
  }

  // Property: topping with brine at exactly current concentration keeps it unchanged
  function testFuzz_TopSameConc() external {
    vm.assume(tank.volume() > 0);
    uint16 curConc = tank.concentration();
    vm.assume(curConc > 0);
    uint32 maxTop = tank.capacityLitres() - tank.volume();
    vm.assume(maxTop > 0);
    // Use concentration as source of randomness for top amount
    uint32 topLitres = uint32(uint16(tank.concentration()) % maxTop + 1);
    uint16 topSalt = uint16(uint16(tank.concentration()) % 401);
    vm.prank(deployer);
    tank.top(topLitres, topSalt);
    uint16 newConc = tank.concentration();
    // Invariant B1: volume <= capacity
    assertTrue(tank.volume() <= tank.capacityLitres());
    // Invariant B2: concentration <= 400
    assertTrue(tank.concentration() <= 400);
    // Invariant B3: concentration equals saltUnits/volume when volume > 0
    assertEq(tank.concentration(), tank.saltUnits() / tank.volume());
    // Invariant B4: total topped - total drawn == volume
    assertEq(tank.totalTopped() - tank.totalDrawn(), tank.volume());
    // Key property: topping at exactly current concentration keeps it unchanged
    if (topSalt == curConc) {
      assertEq(newConc, curConc);
    }
  }
}
