// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {ChainBeasts} from "../src/ChainBeasts.sol";
import {BattleRules} from "../src/BattleRules.sol";

contract ChainBeastsTest is Test {
    ChainBeasts internal game;
    address internal alice;
    address internal bob;
    address internal carol;

    event BeastSummoned(
        uint256 indexed tokenId,
        address indexed owner,
        string name,
        BattleRules.Element element,
        BattleRules.Rarity rarity,
        uint256 power
    );
    event BattleResolved(
        uint256 indexed battleId,
        uint256 indexed attackerBeastId,
        uint256 indexed defenderBeastId,
        uint256 winnerBeastId,
        uint256 loserBeastId,
        address winnerPlayer,
        address loserPlayer,
        uint256 winnerEffectivePower,
        uint256 loserEffectivePower,
        uint256 scoreDelta
    );

    function setUp() public {
        game = new ChainBeasts();
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        carol = makeAddr("carol");
    }

    function _summon(address player, string memory beastName, BattleRules.Element element, uint256 power)
        internal
        returns (uint256 tokenId)
    {
        vm.prank(player);
        tokenId = game.summonBeast(beastName, element, power);
    }

    function testSummonBeastMintsAndStoresData() public {
        uint256 tokenId = _summon(alice, "Cinderpaw", BattleRules.Element.Ember, 42);

        assertEq(tokenId, 1);
        assertEq(game.ownerOf(tokenId), alice);
        assertEq(game.beastCount(), 1);
        assertEq(game.playerCount(), 1);

        ChainBeasts.Beast memory beast = game.getBeast(tokenId);
        assertEq(beast.name, "Cinderpaw");
        assertEq(uint256(beast.element), uint256(BattleRules.Element.Ember));
        assertEq(uint256(beast.rarity), uint256(BattleRules.Rarity.Rare));
        assertEq(beast.power, 42);
        assertEq(beast.wins, 0);
        assertEq(beast.losses, 0);
    }

    function testSummonBeastEmitsBeastSummoned() public {
        vm.expectEmit(true, true, false, true);
        emit BeastSummoned(
            1,
            alice,
            "Tidewisp",
            BattleRules.Element.Tide,
            BattleRules.Rarity.Epic,
            70
        );

        uint256 tokenId = _summon(alice, "Tidewisp", BattleRules.Element.Tide, 70);
        assertEq(tokenId, 1);
    }

    function testSummoningTwiceRegistersPlayerOnce() public {
        _summon(alice, "First", BattleRules.Element.Ember, 10);
        _summon(alice, "Second", BattleRules.Element.Tide, 20);

        assertEq(game.playerCount(), 1);
        assertEq(game.beastCount(), 2);
    }

    function testSummonRevertsOnEmptyName() public {
        vm.expectRevert(ChainBeasts.EmptyName.selector);
        vm.prank(alice);
        game.summonBeast("", BattleRules.Element.Ember, 10);
    }

    function testSummonRevertsOnNameTooLong() public {
        string memory longName = "abcdefghijklmnopqrstuvwxyz1234567";
        assertEq(bytes(longName).length, 33);

        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.NameTooLong.selector, 33, 32));
        vm.prank(alice);
        game.summonBeast(longName, BattleRules.Element.Ember, 10);
    }

    function testSummonRevertsOnPowerOutOfRange() public {
        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidPower.selector, 0, 1, 100));
        vm.prank(alice);
        game.summonBeast("Zero", BattleRules.Element.Ember, 0);

        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidPower.selector, 101, 1, 100));
        vm.prank(alice);
        game.summonBeast("TooStrong", BattleRules.Element.Ember, 101);
    }

    function testRarityForPowerBoundaries() public {
        assertEq(uint256(game.rarityForPower(1)), uint256(BattleRules.Rarity.Common));
        assertEq(uint256(game.rarityForPower(30)), uint256(BattleRules.Rarity.Common));
        assertEq(uint256(game.rarityForPower(31)), uint256(BattleRules.Rarity.Rare));
        assertEq(uint256(game.rarityForPower(60)), uint256(BattleRules.Rarity.Rare));
        assertEq(uint256(game.rarityForPower(61)), uint256(BattleRules.Rarity.Epic));
        assertEq(uint256(game.rarityForPower(85)), uint256(BattleRules.Rarity.Epic));
        assertEq(uint256(game.rarityForPower(86)), uint256(BattleRules.Rarity.Legendary));
        assertEq(uint256(game.rarityForPower(100)), uint256(BattleRules.Rarity.Legendary));

        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidPower.selector, 0, 1, 100));
        game.rarityForPower(0);
    }

    function testBeatsCycle() public {
        assertTrue(game.beats(BattleRules.Element.Ember, BattleRules.Element.Gale));
        assertTrue(game.beats(BattleRules.Element.Gale, BattleRules.Element.Terra));
        assertTrue(game.beats(BattleRules.Element.Terra, BattleRules.Element.Spark));
        assertTrue(game.beats(BattleRules.Element.Spark, BattleRules.Element.Tide));
        assertTrue(game.beats(BattleRules.Element.Tide, BattleRules.Element.Ember));
        assertFalse(game.beats(BattleRules.Element.Ember, BattleRules.Element.Tide));
        assertFalse(game.beats(BattleRules.Element.Ember, BattleRules.Element.Ember));
    }

    function testGetBeastRevertsForUnknownToken() public {
        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidBeast.selector, 999));
        game.getBeast(999);
    }

    function testBeastsOfTracksOwnership() public {
        uint256 first = _summon(alice, "A", BattleRules.Element.Ember, 10);
        uint256 second = _summon(alice, "B", BattleRules.Element.Tide, 20);
        uint256 third = _summon(bob, "C", BattleRules.Element.Terra, 30);

        uint256[] memory aliceIds = game.beastsOf(alice);
        assertEq(aliceIds.length, 2);
        assertEq(aliceIds[0], first);
        assertEq(aliceIds[1], second);

        uint256[] memory bobIds = game.beastsOf(bob);
        assertEq(bobIds.length, 1);
        assertEq(bobIds[0], third);
    }

    function testTransferBeastUpdatesBattleAuthority() public {
        uint256 aliceBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 bobBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);

        vm.prank(alice);
        game.transferFrom(alice, carol, aliceBeast);

        assertEq(game.ownerOf(aliceBeast), carol);
        assertEq(game.beastsOf(alice).length, 0);
        assertEq(game.beastsOf(carol).length, 1);

        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.NotBeastOwner.selector, aliceBeast, alice));
        vm.prank(alice);
        game.battle(aliceBeast, bobBeast);

        vm.prank(carol);
        (uint256 winner, uint256 loser, uint256 delta) = game.battle(aliceBeast, bobBeast);
        assertEq(winner, aliceBeast);
        assertEq(loser, bobBeast);
        assertEq(delta, 18);

        (uint256 carolWins, uint256 carolLosses, uint256 carolScore) = game.playerStats(carol);
        assertEq(carolWins, 1);
        assertEq(carolLosses, 0);
        assertEq(carolScore, 18);
    }

    function testBattleElementAdvantageDeterminesWinner() public {
        uint256 emberBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 galeBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);

        (
            uint256 previewWinner,
            uint256 previewLoser,
            uint256 firstEffective,
            uint256 secondEffective
        ) = game.previewBattle(emberBeast, galeBeast);
        assertEq(previewWinner, emberBeast);
        assertEq(previewLoser, galeBeast);
        assertEq(firstEffective, 4800);
        assertEq(secondEffective, 4000);

        vm.prank(alice);
        (uint256 winner, uint256 loser, uint256 delta) = game.battle(emberBeast, galeBeast);
        assertEq(winner, emberBeast);
        assertEq(loser, galeBeast);
        assertEq(delta, 18);
        assertEq(game.battleCount(), 1);

        ChainBeasts.Beast memory winnerBeast = game.getBeast(emberBeast);
        ChainBeasts.Beast memory loserBeast = game.getBeast(galeBeast);
        assertEq(winnerBeast.wins, 1);
        assertEq(winnerBeast.losses, 0);
        assertEq(loserBeast.wins, 0);
        assertEq(loserBeast.losses, 1);

        (uint256 aliceWins, uint256 aliceLosses, uint256 aliceScore) = game.playerStats(alice);
        assertEq(aliceWins, 1);
        assertEq(aliceLosses, 0);
        assertEq(aliceScore, 18);

        (uint256 bobWins, uint256 bobLosses, uint256 bobScore) = game.playerStats(bob);
        assertEq(bobWins, 0);
        assertEq(bobLosses, 1);
        assertEq(bobScore, 0);
    }

    function testBattleWinnerIndependentOfAttackerOrder() public {
        uint256 emberBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 galeBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);

        vm.prank(bob);
        (uint256 winner, uint256 loser, uint256 delta) = game.battle(galeBeast, emberBeast);
        assertEq(winner, emberBeast);
        assertEq(loser, galeBeast);
        assertEq(delta, 18);

        (uint256 aliceWins, uint256 aliceLosses, uint256 aliceScore) = game.playerStats(alice);
        assertEq(aliceWins, 1);
        assertEq(aliceLosses, 0);
        assertEq(aliceScore, 18);
    }

    function testBattleHigherPowerWins() public {
        uint256 strongBeast = _summon(alice, "Strong", BattleRules.Element.Terra, 50);
        uint256 weakBeast = _summon(bob, "Weak", BattleRules.Element.Terra, 30);

        vm.prank(alice);
        (uint256 winner, uint256 loser, uint256 delta) = game.battle(strongBeast, weakBeast);
        assertEq(winner, strongBeast);
        assertEq(loser, weakBeast);
        assertEq(delta, 30);
    }

    function testBattleTieBreakerLowerTokenIdWins() public {
        uint256 firstBeast = _summon(alice, "SparkA", BattleRules.Element.Spark, 25);
        uint256 secondBeast = _summon(bob, "SparkB", BattleRules.Element.Spark, 25);

        vm.prank(bob);
        (uint256 winner, uint256 loser, uint256 delta) = game.battle(secondBeast, firstBeast);
        assertEq(winner, firstBeast);
        assertEq(loser, secondBeast);
        assertEq(delta, 10);
    }

    function testBattleEmitsBattleResolved() public {
        uint256 emberBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 galeBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);

        vm.expectEmit(true, true, true, true);
        emit BattleResolved(
            1,
            emberBeast,
            galeBeast,
            emberBeast,
            galeBeast,
            alice,
            bob,
            4800,
            4000,
            18
        );

        vm.prank(alice);
        game.battle(emberBeast, galeBeast);
    }

    function testBattleRevertsWhenAttackerNotOwner() public {
        uint256 aliceBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 bobBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);

        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.NotBeastOwner.selector, aliceBeast, bob));
        vm.prank(bob);
        game.battle(aliceBeast, bobBeast);
    }

    function testBattleRevertsWhenCallerOwnsBothBeasts() public {
        uint256 firstBeast = _summon(alice, "First", BattleRules.Element.Ember, 40);
        uint256 secondBeast = _summon(alice, "Second", BattleRules.Element.Gale, 40);

        vm.expectRevert(ChainBeasts.CannotBattleOwnBeast.selector);
        vm.prank(alice);
        game.battle(firstBeast, secondBeast);
    }

    function testBattleRevertsWhenSameBeast() public {
        uint256 firstBeast = _summon(alice, "First", BattleRules.Element.Ember, 40);

        vm.expectRevert(ChainBeasts.CannotBattleSameBeast.selector);
        vm.prank(alice);
        game.battle(firstBeast, firstBeast);
    }

    function testBattleRevertsWhenBeastDoesNotExist() public {
        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidBeast.selector, 999));
        vm.prank(alice);
        game.battle(999, 1);

        uint256 existingBeast = _summon(alice, "Existing", BattleRules.Element.Ember, 10);
        vm.expectRevert(abi.encodeWithSelector(ChainBeasts.InvalidBeast.selector, 999));
        vm.prank(alice);
        game.battle(existingBeast, 999);
    }

    function testLeaderboardEmptyInitially() public {
        assertEq(game.playerCount(), 0);
        ChainBeasts.LeaderboardEntry[] memory entries = game.getLeaderboard();
        assertEq(entries.length, 0);
    }

    function testLeaderboardSortsByScoreThenWins() public {
        uint256 aliceBeast = _summon(alice, "Ember", BattleRules.Element.Ember, 40);
        uint256 bobBeast = _summon(bob, "Gale", BattleRules.Element.Gale, 40);
        uint256 carolBeast = _summon(carol, "Terra", BattleRules.Element.Terra, 40);

        vm.prank(alice);
        game.battle(aliceBeast, bobBeast);

        vm.prank(bob);
        game.battle(bobBeast, carolBeast);

        vm.prank(alice);
        game.battle(aliceBeast, carolBeast);

        assertEq(game.playerCount(), 3);

        ChainBeasts.LeaderboardEntry[] memory entries = game.getLeaderboard();
        assertEq(entries.length, 3);

        assertEq(entries[0].player, alice);
        assertEq(entries[0].score, 28);
        assertEq(entries[0].wins, 2);
        assertEq(entries[0].losses, 0);

        assertEq(entries[1].player, bob);
        assertEq(entries[1].score, 18);
        assertEq(entries[1].wins, 1);
        assertEq(entries[1].losses, 1);

        assertEq(entries[2].player, carol);
        assertEq(entries[2].score, 0);
        assertEq(entries[2].wins, 0);
        assertEq(entries[2].losses, 2);
    }
}
