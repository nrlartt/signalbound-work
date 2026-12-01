// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/**
 * @title PhraseRounds
 * @dev Five different wallets each add one word per round; when the fifth word
 * arrives the round closes and the phrase is stored. Three rounds maximum.
 */
contract PhraseRounds {
    uint256 public constant WORDS = 5;
    uint256 public constant MAX_ROUNDS = 3;

    uint256 public currentRound;
    mapping(uint256 => string) public phraseOf;

    string[5] public words;
    uint256 public wordCount;
    mapping(uint256 => mapping(address => bool)) public roundWriters;
    address[5] public writers;

    error GameOver();
    error BadWord();
    error AlreadyWrote();

    event WordAdded(uint256 indexed round, address indexed author, uint8 slot, string word);
    event RoundClosed(uint256 indexed round, string phrase);

    /**
     * @dev Adds a word to the current round.
     * @param word The word to add (1-20 lowercase ASCII letters a-z).
     */
    function addWord(string calldata word) external {
        // 1. Game over check: no more rounds after MAX_ROUNDS close
        if (currentRound >= MAX_ROUNDS) {
            revert GameOver();
        }

        // 2. Word validity BEFORE duplicate-writer check (brief order)
        uint256 len = bytes(word).length;
        if (len < 1 || len > 20) {
            revert BadWord();
        }
        for (uint256 i = 0; i < len; i++) {
            uint8 b = uint8(bytes(word)[i]);
            if (b < 0x61 || b > 0x7a) {
                revert BadWord();
            }
        }

        // 3. Duplicate-writer check after word is valid
        if (roundWriters[currentRound][msg.sender]) {
            revert AlreadyWrote();
        }

        uint8 slot = uint8(wordCount);
        words[slot] = word;
        writers[slot] = msg.sender;
        wordCount++;
        roundWriters[currentRound][msg.sender] = true;

        emit WordAdded(currentRound, msg.sender, slot, word);

        if (wordCount == WORDS) {
            string memory phrase = buildPhrase();
            phraseOf[currentRound] = phrase;
            emit RoundClosed(currentRound, phrase);

            // Clear every writer entry for the closing round so the next round
            // starts with clean writer state, not stale booleans.
            for (uint256 i = 0; i < WORDS; i++) {
                address writer = writers[i];
                roundWriters[currentRound][writer] = false;
                words[i] = "";
                writers[i] = address(0);
            }
            wordCount = 0;
            currentRound++;
        }
    }

    /**
     * @dev Restarts the game after it is over. Resets currentRound to 0 so a
     * new game can begin. Reverts GameOver if the game is not over.
     */
    function restart() external {
        if (currentRound < MAX_ROUNDS) {
            revert GameOver();
        }
        currentRound = 0;
    }

    /**
     * @dev Joins the current round's words with single spaces into one phrase string.
     * @return phrase The joined phrase.
     */
    function buildPhrase() private view returns (string memory) {
        bytes memory result = new bytes(0);
        for (uint256 i = 0; i < WORDS; i++) {
            if (i > 0) {
                result = bytes.concat(result, bytes(" "));
            }
            result = bytes.concat(result, bytes(words[i]));
        }
        return string(result);
    }
}