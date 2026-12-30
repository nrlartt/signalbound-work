// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/JacquardCardArchive.sol";

contract JacquardCardArchiveTest is Test {
    JacquardCardArchive public archive;
    address public curator;
    address public cataloguer;
    address public stranger;

    bytes8 internal constant CODE = bytes8("PATTERN1");
    bytes internal constant TITLE = bytes("Willow Leaf");

    function setUp() public {
        curator = address(this);
        cataloguer = makeAddr("cataloguer");
        stranger = makeAddr("stranger");
        archive = new JacquardCardArchive();
    }

    function testRegisterPattern() public {
        archive.registerPattern(CODE, TITLE, 400);
        assertEq(archive.patternCount(), 1);
        (bytes8 codeOut, bytes memory titleOut, uint16 hookCount, bool isSealed, uint256 cardCountOut) =
            archive.getPattern(CODE);
        assertEq(codeOut, CODE);
        assertEq(keccak256(titleOut), keccak256(TITLE));
        assertEq(uint256(hookCount), 400);
        assertFalse(isSealed);
        assertEq(cardCountOut, 0);
        assertEq(archive.archiveCurator(), curator);
    }

    function testRegisterPatternEmitsEvent() public {
        vm.expectEmit(true, false, false, true);
        emit JacquardCardArchive.PatternRegistered(CODE, TITLE, 400);
        archive.registerPattern(CODE, TITLE, 400);
    }

    function testDuplicateCodeReverts() public {
        archive.registerPattern(CODE, TITLE, 400);
        vm.expectRevert(JacquardCardArchive.DuplicateCode.selector);
        archive.registerPattern(CODE, bytes("Other"), 500);
    }

    function testRegisterInvalidTitleReverts() public {
        vm.expectRevert(JacquardCardArchive.InvalidTitle.selector);
        archive.registerPattern(CODE, bytes(""), 400);

        bytes memory longTitle = new bytes(49);
        for (uint256 i = 0; i < 49; i++) {
            longTitle[i] = bytes1("A");
        }
        vm.expectRevert(JacquardCardArchive.InvalidTitle.selector);
        archive.registerPattern(bytes8("LONG"), longTitle, 400);
    }

    function testRegisterInvalidHookCountReverts() public {
        vm.expectRevert(JacquardCardArchive.InvalidHookCount.selector);
        archive.registerPattern(CODE, TITLE, 99);

        vm.expectRevert(JacquardCardArchive.InvalidHookCount.selector);
        archive.registerPattern(bytes8("HIGH"), TITLE, 1201);
    }

    function testOnlyCuratorCanRegister() public {
        vm.prank(stranger);
        vm.expectRevert(JacquardCardArchive.NotCurator.selector);
        archive.registerPattern(CODE, TITLE, 400);
    }

    function testCardOrdering() public {
        archive.registerPattern(CODE, TITLE, 400);
        archive.addCard(CODE, 0x0000000F);
        archive.addCard(CODE, 0x000000F0);
        archive.addCard(CODE, 0x00000F00);

        assertEq(archive.cardCount(CODE), 3);
        assertEq(uint256(archive.getCard(CODE, 1)), uint256(0x0000000F));
        assertEq(uint256(archive.getCard(CODE, 2)), uint256(0x000000F0));
        assertEq(uint256(archive.getCard(CODE, 3)), uint256(0x00000F00));
    }

    function testCardOrderingStartsAtOne() public {
        archive.registerPattern(CODE, TITLE, 400);
        vm.expectRevert(JacquardCardArchive.BadPosition.selector);
        archive.getCard(CODE, 0);
        vm.expectRevert(JacquardCardArchive.BadPosition.selector);
        archive.getCard(CODE, 1);

        archive.addCard(CODE, 0x00000001);
        assertEq(uint256(archive.getCard(CODE, 1)), uint256(0x00000001));
        vm.expectRevert(JacquardCardArchive.BadPosition.selector);
        archive.getCard(CODE, 2);
    }

    function testAddCardEmitsEvent() public {
        archive.registerPattern(CODE, TITLE, 400);
        vm.expectEmit(true, true, false, true);
        emit JacquardCardArchive.CardAdded(CODE, 1, 0x0000000F);
        archive.addCard(CODE, 0x0000000F);
    }

    function testSealing() public {
        archive.registerPattern(CODE, TITLE, 400);
        archive.addCard(CODE, 0x0000000F);
        archive.sealPattern(CODE);

        (, , , bool isSealed,) = archive.getPattern(CODE);
        assertTrue(isSealed);

        vm.expectRevert(JacquardCardArchive.Sealed.selector);
        archive.addCard(CODE, 0x000000F0);
    }

    function testSealEmitsEvent() public {
        archive.registerPattern(CODE, TITLE, 400);
        vm.expectEmit(true, false, false, true);
        emit JacquardCardArchive.PatternSealed(CODE);
        archive.sealPattern(CODE);
    }

    function testOnlyCuratorCanSeal() public {
        archive.registerPattern(CODE, TITLE, 400);
        vm.prank(stranger);
        vm.expectRevert(JacquardCardArchive.NotCurator.selector);
        archive.sealPattern(CODE);
    }

    function testPermissionsCataloguerCanAdd() public {
        archive.registerPattern(CODE, TITLE, 400);

        vm.prank(stranger);
        vm.expectRevert(JacquardCardArchive.NotAuthorized.selector);
        archive.addCard(CODE, 0x0000000F);

        archive.setCataloguer(cataloguer, true);
        vm.prank(cataloguer);
        archive.addCard(CODE, 0x0000000F);
        assertEq(archive.cardCount(CODE), 1);
    }

    function testCuratorCanAddCard() public {
        archive.registerPattern(CODE, TITLE, 400);
        archive.addCard(CODE, 0x00000001);
        assertEq(archive.cardCount(CODE), 1);
    }

    function testRevokedCataloguerCannotAdd() public {
        archive.registerPattern(CODE, TITLE, 400);
        archive.setCataloguer(cataloguer, true);
        archive.setCataloguer(cataloguer, false);

        vm.prank(cataloguer);
        vm.expectRevert(JacquardCardArchive.NotAuthorized.selector);
        archive.addCard(CODE, 0x0000000F);
    }

    function testOnlyCuratorCanSetCataloguer() public {
        vm.prank(stranger);
        vm.expectRevert(JacquardCardArchive.NotCurator.selector);
        archive.setCataloguer(cataloguer, true);
    }

    function testCataloguerSetEvent() public {
        vm.expectEmit(true, false, false, true);
        emit JacquardCardArchive.CataloguerSet(cataloguer, true);
        archive.setCataloguer(cataloguer, true);
    }

    function testHookCounting() public {
        archive.registerPattern(CODE, TITLE, 400);
        archive.addCard(CODE, 0x0000000F);
        assertEq(archive.liftedHooks(CODE, 1), 4);

        archive.addCard(CODE, 0xFFFFFFFF);
        assertEq(archive.liftedHooks(CODE, 2), 32);

        archive.addCard(CODE, 0x00000000);
        assertEq(archive.liftedHooks(CODE, 3), 0);

        archive.addCard(CODE, 0x80000001);
        assertEq(archive.liftedHooks(CODE, 4), 2);
    }

    function testUnknownPatternReverts() public {
        vm.expectRevert(JacquardCardArchive.UnknownPattern.selector);
        archive.getPattern(CODE);

        vm.expectRevert(JacquardCardArchive.UnknownPattern.selector);
        archive.cardCount(CODE);

        vm.expectRevert(JacquardCardArchive.UnknownPattern.selector);
        archive.getCard(CODE, 1);

        vm.expectRevert(JacquardCardArchive.UnknownPattern.selector);
        archive.sealPattern(CODE);

        vm.expectRevert(JacquardCardArchive.UnknownPattern.selector);
        archive.addCard(CODE, 0x00000001);
    }
  }
