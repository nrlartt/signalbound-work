// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/RadiocarbonLabBook.sol";

contract RadiocarbonLabBookTest is Test {
    RadiocarbonLabBook lab;
    address director;
    address analyst;

    function setUp() public {
        director = address(this);
        analyst = makeAddr("analyst");
        lab = new RadiocarbonLabBook();
    }

    function testLifecycle() public {
        uint256 id = lab.registerSample(bytes12("LAB001"), 1);
        lab.markPretreatmentComplete(id);
        lab.authoriseAnalyst(analyst, true);
        vm.prank(analyst);
        uint256 rev = lab.submitResult(id, 1200, 30);
        assertEq(rev, 1);
        RadiocarbonLabBook.Revision memory r = lab.getCurrentRevision(id);
        assertEq(r.age, 1200);
    }

    function testUntreatedCannotResult() public {
        uint256 id = lab.registerSample(bytes12("LAB002"), 2);
        lab.authoriseAnalyst(analyst, true);
        vm.prank(analyst);
        vm.expectRevert(RadiocarbonLabBook.NotPretreated.selector);
        lab.submitResult(id, 100, 10);
    }

    function testRejectedCannotResult() public {
        uint256 id = lab.registerSample(bytes12("LAB003"), 3);
        lab.rejectSample(id);
        lab.authoriseAnalyst(analyst, true);
        vm.prank(analyst);
        vm.expectRevert(RadiocarbonLabBook.RejectedSample.selector);
        lab.submitResult(id, 100, 10);
    }

    function testPermissions() public {
        vm.prank(makeAddr("other"));
        vm.expectRevert(RadiocarbonLabBook.NotLabDirector.selector);
        lab.registerSample(bytes12("LAB004"), 4);
    }

    function testRevisionHistory() public {
        uint256 id = lab.registerSample(bytes12("LAB005"), 1);
        lab.markPretreatmentComplete(id);
        lab.authoriseAnalyst(analyst, true);
        vm.startPrank(analyst);
        lab.submitResult(id, 1000, 20);
        lab.submitResult(id, 900, 25);
        vm.stopPrank();
        RadiocarbonLabBook.Revision[] memory history = lab.getRevisionHistory(id);
        assertEq(history.length, 2);
        assertEq(history[1].previousRevision, 1);
    }
}
