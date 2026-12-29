// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SeedVaultAccessions.sol";

contract SeedVaultAccessionsTest is Test {
    SeedVaultAccessions vault;
    address curator;
    address stranger;

    function setUp() public {
        curator = address(this);
        stranger = makeAddr("stranger");
        vault = new SeedVaultAccessions();
    }

    function testRegisterAccession() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        assertEq(vault.accessionCount(), 1);
        SeedVaultAccessions.Accession memory accession = vault.getAccession(bytes16("ABC123"));
        assertEq(accession.cropName, "Wheat");
        assertEq(accession.seedCount, 500);
        assertFalse(vault.needsRegeneration(bytes16("ABC123")));
    }

    function testDuplicateRejection() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vm.expectRevert(abi.encodeWithSelector(SeedVaultAccessions.DuplicateAccession.selector, bytes16("ABC123")));
        vault.registerAccession(bytes16("ABC123"), "Barley", 300);
    }

    function testZeroCodeRejected() public {
        vm.expectRevert(abi.encodeWithSelector(SeedVaultAccessions.InvalidAccessionCode.selector, bytes16(0)));
        vault.registerAccession(bytes16(0), "Wheat", 500);

        vm.expectRevert(abi.encodeWithSelector(SeedVaultAccessions.InvalidAccessionCode.selector, bytes16(0)));
        vault.getAccession(bytes16(0));
    }

    function testGerminationCalculationAndFlagging() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 80);
        SeedVaultAccessions.Accession memory accession = vault.getAccession(bytes16("ABC123"));
        assertEq(accession.seedCount, 400);
        assertEq(accession.lastGerminationPercent, 80);
        assertTrue(vault.needsRegeneration(bytes16("ABC123")));
    }

    function testNoFlagWhenGerminationHighEnough() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 90);
        assertFalse(vault.needsRegeneration(bytes16("ABC123")));
    }

    function testStaleFlagClearedByLaterHighTest() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 80);
        assertTrue(vault.needsRegeneration(bytes16("ABC123")));
        vault.recordGerminationTest(bytes16("ABC123"), 100, 90);
        assertFalse(vault.needsRegeneration(bytes16("ABC123")));
    }

    function testRegenerationClearsFlag() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 80);
        vault.addRegeneratedSeeds(bytes16("ABC123"), 100);
        SeedVaultAccessions.Accession memory accession = vault.getAccession(bytes16("ABC123"));
        assertEq(accession.seedCount, 500);
        assertFalse(vault.needsRegeneration(bytes16("ABC123")));
    }

    function testZeroRegeneratedSeedsRejected() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 80);
        vm.expectRevert(SeedVaultAccessions.ZeroRegeneratedSeeds.selector);
        vault.addRegeneratedSeeds(bytes16("ABC123"), 0);
    }

    function testRegenerationLimit() public {
        vault.registerAccession(bytes16("ABC123"), "Wheat", 99950);
        vault.recordGerminationTest(bytes16("ABC123"), 100, 80);
        vm.expectRevert(abi.encodeWithSelector(SeedVaultAccessions.RegenerationExceedsLimit.selector, 100001));
        vault.addRegeneratedSeeds(bytes16("ABC123"), 151);
    }

    function testUnauthorizedCaller() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(SeedVaultAccessions.NotCurator.selector, stranger));
        vault.registerAccession(bytes16("ABC123"), "Wheat", 500);
    }
}
