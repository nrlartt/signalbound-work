// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/QanatShaftArchive.sol";

contract QanatShaftArchiveTest is Test {
    QanatShaftArchive archive;
    address chief;
    address inspector;
    address stranger;

    function setUp() public {
        chief = address(this);
        archive = new QanatShaftArchive();
        inspector = makeAddr("inspector");
        stranger = makeAddr("stranger");
        archive.addInspector(inspector);
    }

    function testChiefIsDeployer() public {
        assertEq(archive.chiefSurveyor(), address(this));
    }

    function testInspectorCanFile() public {
        vm.prank(inspector);
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 2);
        assertEq(archive.reportCount(), 1);
    }

    function testChiefCanFile() public {
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 2);
        assertEq(archive.reportCount(), 1);
    }

    function testStrangerCannotFile() public {
        vm.prank(stranger);
        vm.expectRevert(QanatShaftArchive.NotAuthorized.selector);
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 2);
    }

    function testOnlyChiefManagesInspectors() public {
        vm.prank(inspector);
        vm.expectRevert(QanatShaftArchive.NotAuthorized.selector);
        archive.addInspector(stranger);
    }

    function testInvalidReports() public {
        vm.expectRevert(QanatShaftArchive.EmptyCode.selector);
        archive.fileReport(bytes8(0), 1, 10, 5, 2);

        vm.expectRevert(QanatShaftArchive.InvalidDepth.selector);
        archive.fileReport(bytes8("QNT1"), 1, 0, 5, 2);

        vm.expectRevert(QanatShaftArchive.InvalidDepth.selector);
        archive.fileReport(bytes8("QNT1"), 1, 301, 5, 2);

        vm.expectRevert(QanatShaftArchive.InvalidFlow.selector);
        archive.fileReport(bytes8("QNT1"), 1, 10, 2001, 2);

        vm.expectRevert(QanatShaftArchive.InvalidGrade.selector);
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 0);

        vm.expectRevert(QanatShaftArchive.InvalidGrade.selector);
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 5);
    }

    function testLatestReport() public {
        archive.fileReport(bytes8("QNT1"), 1, 10, 5, 2);
        archive.fileReport(bytes8("QNT1"), 1, 12, 6, 3);
        QanatShaftArchive.Report memory r = archive.latestReport(bytes8("QNT1"), 1);
        assertEq(r.depth, 12);
        assertEq(r.grade, 3);
    }

    function testNoReportReverts() public {
        vm.expectRevert(QanatShaftArchive.NoReport.selector);
        archive.latestReport(bytes8("QNT1"), 1);
    }
}
