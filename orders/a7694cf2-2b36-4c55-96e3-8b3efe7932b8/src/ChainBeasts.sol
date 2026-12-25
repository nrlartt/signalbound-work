// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {BattleRules} from "./BattleRules.sol";

/// @title ChainBeasts
/// @notice Beast ownership, summoning, deterministic battles, scores and leaderboard for ChainBeasts Arena.
contract ChainBeasts is ERC721 {
    uint256 public constant MIN_POWER = 1;
    uint256 public constant MAX_POWER = 100;
    uint256 public constant MAX_NAME_LENGTH = 32;

    struct Beast {
        string name;
        BattleRules.Element element;
        BattleRules.Rarity rarity;
        uint256 power;
        uint256 wins;
        uint256 losses;
    }

    struct PlayerStats {
        uint256 wins;
        uint256 losses;
        uint256 score;
    }

    struct LeaderboardEntry {
        address player;
        uint256 score;
        uint256 wins;
        uint256 losses;
    }

    struct BattleOutcome {
        uint256 winnerBeastId;
        uint256 loserBeastId;
        uint256 winnerEffectivePower;
        uint256 loserEffectivePower;
        uint256 scoreDelta;
    }

    uint256 private _nextBeastId = 1;
    uint256 public battleCount;
    address[] private _players;
    mapping(address => bool) private _registeredPlayers;
    mapping(uint256 => Beast) private _beasts;
    mapping(address => PlayerStats) public playerStats;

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
    event ScoreUpdated(address indexed player, uint256 score, uint256 wins, uint256 losses);

    error EmptyName();
    error NameTooLong(uint256 length, uint256 maxLength);
    error InvalidPower(uint256 power, uint256 minPower, uint256 maxPower);
    error InvalidBeast(uint256 tokenId);
    error NotBeastOwner(uint256 tokenId, address caller);
    error CannotBattleOwnBeast();
    error CannotBattleSameBeast();

    constructor() ERC721("ChainBeasts", "CBST") {}

    /// @notice Summons a new beast NFT for `msg.sender`.
    /// @param name Beast name; must be 1..32 bytes.
    /// @param element Elemental type used by the deterministic battle matrix.
    /// @param power Base power; must be 1..100.
    /// @return tokenId Newly minted ERC-721 token ID.
    function summonBeast(string calldata name, BattleRules.Element element, uint256 power)
        external
        returns (uint256 tokenId)
    {
        uint256 nameLength = bytes(name).length;
        if (nameLength == 0) revert EmptyName();
        if (nameLength > MAX_NAME_LENGTH) revert NameTooLong(nameLength, MAX_NAME_LENGTH);
        if (power < MIN_POWER || power > MAX_POWER) revert InvalidPower(power, MIN_POWER, MAX_POWER);

        tokenId = _nextBeastId;
        _nextBeastId = tokenId + 1;
        BattleRules.Rarity rarity = BattleRules.rarityForPower(power);

        _registerPlayer(msg.sender);
        _beasts[tokenId] = Beast({
            name: name,
            element: element,
            rarity: rarity,
            power: power,
            wins: 0,
            losses: 0
        });
        _safeMint(msg.sender, tokenId);

        emit BeastSummoned(tokenId, msg.sender, name, element, rarity, power);
    }

    /// @notice Battles the caller's beast against any other beast owned by a different player.
    /// @dev Deterministic: higher effective power wins; equal effective power is broken by lower token ID.
    /// @return winnerBeastId Winning beast token ID.
    /// @return loserBeastId Losing beast token ID.
    /// @return scoreDelta Score awarded to the winner's owner.
    function battle(uint256 attackerBeastId, uint256 defenderBeastId)
        external
        returns (uint256 winnerBeastId, uint256 loserBeastId, uint256 scoreDelta)
    {
        if (attackerBeastId == defenderBeastId) revert CannotBattleSameBeast();
        _requireBeast(attackerBeastId);
        _requireBeast(defenderBeastId);

        address attackerOwner = ownerOf(attackerBeastId);
        if (attackerOwner != msg.sender) revert NotBeastOwner(attackerBeastId, msg.sender);
        if (ownerOf(defenderBeastId) == attackerOwner) revert CannotBattleOwnBeast();

        BattleOutcome memory outcome = _settleBattle(attackerBeastId, defenderBeastId);
        winnerBeastId = outcome.winnerBeastId;
        loserBeastId = outcome.loserBeastId;
        scoreDelta = outcome.scoreDelta;

        _emitBattleResolved(attackerBeastId, defenderBeastId, outcome);
    }

    /// @notice Previews a battle without changing state.
    /// @return winnerBeastId Predicted winning beast token ID.
    /// @return loserBeastId Predicted losing beast token ID.
    /// @return firstEffectivePower Effective power of `firstBeastId` in hundredths.
    /// @return secondEffectivePower Effective power of `secondBeastId` in hundredths.
    function previewBattle(uint256 firstBeastId, uint256 secondBeastId)
        external
        view
        returns (
            uint256 winnerBeastId,
            uint256 loserBeastId,
            uint256 firstEffectivePower,
            uint256 secondEffectivePower
        )
    {
        if (firstBeastId == secondBeastId) revert CannotBattleSameBeast();
        _requireBeast(firstBeastId);
        _requireBeast(secondBeastId);
        return _resolve(firstBeastId, secondBeastId);
    }

    /// @notice Returns the stored beast data for an existing token.
    function getBeast(uint256 tokenId) external view returns (Beast memory) {
        _requireBeast(tokenId);
        return _beasts[tokenId];
    }

    /// @notice Returns the total number of beasts ever summoned.
    function beastCount() external view returns (uint256) {
        return _nextBeastId - 1;
    }

    /// @notice Returns all token IDs currently owned by `owner`.
    function beastsOf(address owner) external view returns (uint256[] memory tokenIds) {
        uint256 total = _nextBeastId - 1;
        uint256 ownedCount;
        for (uint256 tokenId = 1; tokenId <= total; tokenId++) {
            if (_ownerOf(tokenId) == owner) {
                ownedCount++;
            }
        }

        tokenIds = new uint256[](ownedCount);
        uint256 index;
        for (uint256 tokenId = 1; tokenId <= total; tokenId++) {
            if (_ownerOf(tokenId) == owner) {
                tokenIds[index] = tokenId;
                index++;
            }
        }
    }

    /// @notice Number of distinct addresses registered through summoning or battle.
    function playerCount() external view returns (uint256) {
        return _players.length;
    }

    /// @notice Returns every registered player sorted by score descending, then wins descending, losses ascending, address ascending.
    function getLeaderboard() external view returns (LeaderboardEntry[] memory) {
        uint256 length = _players.length;
        LeaderboardEntry[] memory entries = new LeaderboardEntry[](length);

        for (uint256 i = 0; i < length; i++) {
            address player = _players[i];
            PlayerStats storage stats = playerStats[player];
            entries[i] = LeaderboardEntry({
                player: player,
                score: stats.score,
                wins: stats.wins,
                losses: stats.losses
            });
        }

        for (uint256 i = 1; i < length; i++) {
            LeaderboardEntry memory current = entries[i];
            uint256 j = i;
            while (j > 0 && _ranksBefore(current, entries[j - 1])) {
                entries[j] = entries[j - 1];
                j--;
            }
            entries[j] = current;
        }

        return entries;
    }

    /// @notice Maps a power value to its rarity tier after validating the range.
    function rarityForPower(uint256 power) external pure returns (BattleRules.Rarity) {
        if (power < MIN_POWER || power > MAX_POWER) revert InvalidPower(power, MIN_POWER, MAX_POWER);
        return BattleRules.rarityForPower(power);
    }

    /// @notice Exposes the elemental advantage matrix.
    function beats(BattleRules.Element attacker, BattleRules.Element defender) external pure returns (bool) {
        return BattleRules.beats(attacker, defender);
    }

    function _requireBeast(uint256 tokenId) internal view {
        if (_ownerOf(tokenId) == address(0)) revert InvalidBeast(tokenId);
    }

    function _registerPlayer(address player) internal {
        if (!_registeredPlayers[player]) {
            _registeredPlayers[player] = true;
            _players.push(player);
        }
    }

    function _settleBattle(uint256 attackerBeastId, uint256 defenderBeastId)
        internal
        returns (BattleOutcome memory outcome)
    {
        uint256 winnerId;
        uint256 loserId;
        uint256 firstEffective;
        uint256 secondEffective;
        (winnerId, loserId, firstEffective, secondEffective) = _resolve(
            attackerBeastId,
            defenderBeastId
        );

        outcome.winnerBeastId = winnerId;
        outcome.loserBeastId = loserId;

        if (winnerId == attackerBeastId) {
            outcome.winnerEffectivePower = firstEffective;
            outcome.loserEffectivePower = secondEffective;
        } else {
            outcome.winnerEffectivePower = secondEffective;
            outcome.loserEffectivePower = firstEffective;
        }
        outcome.scoreDelta = BattleRules.scoreDelta(
            outcome.winnerEffectivePower,
            outcome.loserEffectivePower
        );

        address winnerPlayer = ownerOf(winnerId);
        address loserPlayer = ownerOf(loserId);
        _registerPlayer(winnerPlayer);
        _registerPlayer(loserPlayer);

        _beasts[winnerId].wins += 1;
        _beasts[loserId].losses += 1;
        playerStats[winnerPlayer].wins += 1;
        playerStats[winnerPlayer].score += outcome.scoreDelta;
        playerStats[loserPlayer].losses += 1;
        battleCount += 1;

        _emitScoreUpdated(winnerPlayer);
        _emitScoreUpdated(loserPlayer);
    }

    function _emitBattleResolved(
        uint256 attackerBeastId,
        uint256 defenderBeastId,
        BattleOutcome memory outcome
    ) internal {
        emit BattleResolved(
            battleCount,
            attackerBeastId,
            defenderBeastId,
            outcome.winnerBeastId,
            outcome.loserBeastId,
            ownerOf(outcome.winnerBeastId),
            ownerOf(outcome.loserBeastId),
            outcome.winnerEffectivePower,
            outcome.loserEffectivePower,
            outcome.scoreDelta
        );
    }

    function _emitScoreUpdated(address player) internal {
        PlayerStats storage stats = playerStats[player];
        emit ScoreUpdated(player, stats.score, stats.wins, stats.losses);
    }

    function _resolve(uint256 firstBeastId, uint256 secondBeastId)
        internal
        view
        returns (
            uint256 winnerBeastId,
            uint256 loserBeastId,
            uint256 firstEffectivePower,
            uint256 secondEffectivePower
        )
    {
        Beast storage firstBeast = _beasts[firstBeastId];
        Beast storage secondBeast = _beasts[secondBeastId];
        firstEffectivePower = BattleRules.effectivePower(
            firstBeast.power,
            firstBeast.element,
            secondBeast.element
        );
        secondEffectivePower = BattleRules.effectivePower(
            secondBeast.power,
            secondBeast.element,
            firstBeast.element
        );

        if (firstEffectivePower > secondEffectivePower) {
            winnerBeastId = firstBeastId;
            loserBeastId = secondBeastId;
        } else if (secondEffectivePower > firstEffectivePower) {
            winnerBeastId = secondBeastId;
            loserBeastId = firstBeastId;
        } else if (firstBeastId <= secondBeastId) {
            winnerBeastId = firstBeastId;
            loserBeastId = secondBeastId;
        } else {
            winnerBeastId = secondBeastId;
            loserBeastId = firstBeastId;
        }
    }

    function _ranksBefore(LeaderboardEntry memory a, LeaderboardEntry memory b)
        internal
        pure
        returns (bool)
    {
        if (a.score != b.score) return a.score > b.score;
        if (a.wins != b.wins) return a.wins > b.wins;
        if (a.losses != b.losses) return a.losses < b.losses;
        return uint160(a.player) < uint160(b.player);
    }
}
