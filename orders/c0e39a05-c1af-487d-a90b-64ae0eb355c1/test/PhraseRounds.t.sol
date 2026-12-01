// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/PhraseRounds.sol";

contract PhraseRoundsTest is Test {
    PhraseRounds public game;

    function setUp() public {
        game = new PhraseRounds();
    }

    function test_FifthWordClosesRound() public {
        vm.prank(makeAddr("a"));
        game.addWord("red");
        vm.prank(makeAddr("b"));
        game.addWord("kite");
        vm.prank(makeAddr("c"));
        game.addWord("over");
        vm.prank(makeAddr("d"));
        game.addWord("the");
        vm.prank(makeAddr("e"));
        game.addWord("sea");

        assertEq(game.phraseOf(0), "red kite over the sea");
        assertEq(game.currentRound(), 1);
        assertEq(game.wordCount(), 0);
    }

    function test_SlotsCountUp() public {
        vm.prank(makeAddr("a"));
        game.addWord("red");
        vm.prank(makeAddr("b"));
        game.addWord("kite");
        vm.prank(makeAddr("c"));
        game.addWord("over");
        vm.prank(makeAddr("d"));
        game.addWord("the");
        vm.prank(makeAddr("e"));
        game.addWord("sea");

        assertEq(game.wordCount(), 0);
    }

    function test_EmptyWordReverts() public {
        vm.expectRevert(PhraseRounds.BadWord.selector);
        game.addWord("");
    }

    function test_TwentyOneLettersReverts() public {
        vm.expectRevert(PhraseRounds.BadWord.selector);
        game.addWord("abcdefghijklmnopqrstuvw");
    }

    function test_TwentyLettersAccepted() public {
        vm.prank(makeAddr("a"));
        game.addWord("abcdefghijklmnopqrst");
        assertEq(game.wordCount(), 1);
    }

    function test_UppercaseReverts() public {
        vm.expectRevert(PhraseRounds.BadWord.selector);
        game.addWord("Red");
    }

    function test_SpaceReverts() public {
        vm.expectRevert(PhraseRounds.BadWord.selector);
        game.addWord("red kite");
    }

    function test_SameWalletTwiceReverts() public {
        address user = makeAddr("user");
        vm.prank(user);
        game.addWord("red");
        vm.expectRevert(PhraseRounds.AlreadyWrote.selector);
        vm.prank(user);
        game.addWord("kite");
    }

    function test_GameOverAfterThreeRounds() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("a"));
        game.addWord("red");
    }

    function test_WriterReleasedAfterRoundClose() public {
        address a = makeAddr("a");
        address b = makeAddr("b");
        address c = makeAddr("c");
        address d = makeAddr("d");
        address e = makeAddr("e");

        vm.prank(a);
        game.addWord("red");
        vm.prank(b);
        game.addWord("kite");
        vm.prank(c);
        game.addWord("over");
        vm.prank(d);
        game.addWord("the");
        vm.prank(e);
        game.addWord("sea");

        assertFalse(game.roundWriters(0, a));
        assertFalse(game.roundWriters(0, b));
        assertFalse(game.roundWriters(0, c));
        assertFalse(game.roundWriters(0, d));
        assertFalse(game.roundWriters(0, e));

        vm.prank(a);
        game.addWord("blue");
        assertEq(game.wordCount(), 1);
        assertTrue(game.roundWriters(1, a));
    }

    function test_WriterStateCleanAcrossRounds() public {
        address[] memory r0 = new address[](5);
        r0[0] = makeAddr("a"); r0[1] = makeAddr("b"); r0[2] = makeAddr("c");
        r0[3] = makeAddr("d"); r0[4] = makeAddr("e");
        address[] memory r1 = new address[](5);
        r1[0] = makeAddr("f"); r1[1] = makeAddr("g"); r1[2] = makeAddr("h");
        r1[3] = makeAddr("i"); r1[4] = makeAddr("j");

        for (uint256 i = 0; i < 5; i++) {
            vm.prank(r0[i]);
            game.addWord("red");
        }
        assertEq(game.currentRound(), 1);

        for (uint256 i = 0; i < 5; i++) {
            vm.prank(r1[i]);
            game.addWord("blue");
        }
        assertEq(game.currentRound(), 2);

        for (uint256 i = 0; i < 5; i++) {
            assertFalse(game.roundWriters(2, r0[i]));
            assertFalse(game.roundWriters(2, r1[i]));
        }

        vm.prank(r0[0]);
        game.addWord("green");
        assertTrue(game.roundWriters(2, r0[0]));
    }

    function test_AlreadyWroteTakesPrecedenceOverBadWord() public {
        address user = makeAddr("user");
        vm.prank(user);
        game.addWord("red");
        vm.expectRevert(PhraseRounds.AlreadyWrote.selector);
        vm.prank(user);
        game.addWord("kite");
    }

    function test_InvalidWordBeforeAlreadyWroteRevertsBadWord() public {
        address user = makeAddr("user");
        vm.prank(user);
        game.addWord("red");
        vm.expectRevert(PhraseRounds.BadWord.selector);
        vm.prank(user);
        game.addWord("UPPERCASE");
    }

    function test_InvalidWordAfterGameOverRevertsGameOver() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("fresh"));
        game.addWord("UPPERCASE");
    }

    function test_BadWordReachable() public {
        vm.expectRevert(PhraseRounds.BadWord.selector);
        game.addWord("");
    }

    function test_AlreadyWroteReachable() public {
        address user = makeAddr("user");
        vm.prank(user);
        game.addWord("red");
        vm.expectRevert(PhraseRounds.AlreadyWrote.selector);
        vm.prank(user);
        game.addWord("blue");
    }

    function test_GameOverReachable() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }
        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("z"));
        game.addWord("red");
    }

    function test_InvalidWordAfterGameOverRevertsGameOverNotBadWord() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("fresh"));
        game.addWord("UPPERCASE");
    }

    function test_RepeatWriterAfterGameOverRevertsGameOver() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("a"));
        game.addWord("red");
    }

    function test_NewGameAfterGameOver() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("fresh"));
        game.addWord("start");

        game.restart();
        assertEq(game.currentRound(), 0);

        vm.prank(makeAddr("a"));
        game.addWord("red");
        assertEq(game.currentRound(), 0);
        assertEq(game.wordCount(), 1);
    }

    function test_RestartRevertsWhenNotGameOver() public {
        vm.expectRevert(PhraseRounds.GameOver.selector);
        game.restart();
    }

    function test_RoundLimitKeepsTrack() public {
        for (uint256 r = 0; r < 3; r++) {
            vm.prank(makeAddr("a"));
            game.addWord("red");
            vm.prank(makeAddr("b"));
            game.addWord("kite");
            vm.prank(makeAddr("c"));
            game.addWord("over");
            vm.prank(makeAddr("d"));
            game.addWord("the");
            vm.prank(makeAddr("e"));
            game.addWord("sea");
        }

        vm.expectRevert(PhraseRounds.GameOver.selector);
        vm.prank(makeAddr("anyone"));
        game.addWord("word");
    }
}