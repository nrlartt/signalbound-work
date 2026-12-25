// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title BattleRules
/// @notice Deterministic elemental battle math for ChainBeasts Arena.
library BattleRules {
    enum Element {
        Ember,
        Tide,
        Terra,
        Gale,
        Spark
    }

    enum Rarity {
        Common,
        Rare,
        Epic,
        Legendary
    }

    uint256 internal constant ELEMENT_ADVANTAGE_PERCENT = 20;
    uint256 internal constant BASE_WIN_SCORE = 10;

    /// @notice Returns true when `attacker` has an elemental advantage over `defender`.
    /// @dev Cycle: Ember > Gale > Terra > Spark > Tide > Ember.
    function beats(Element attacker, Element defender) internal pure returns (bool) {
        return (attacker == Element.Ember && defender == Element.Gale)
            || (attacker == Element.Gale && defender == Element.Terra)
            || (attacker == Element.Terra && defender == Element.Spark)
            || (attacker == Element.Spark && defender == Element.Tide)
            || (attacker == Element.Tide && defender == Element.Ember);
    }

    /// @notice Effective power in hundredths, including the 20% elemental bonus.
    function effectivePower(uint256 power, Element own, Element opponent) internal pure returns (uint256) {
        uint256 scaled = power * 100;
        if (beats(own, opponent)) {
            scaled += (scaled * ELEMENT_ADVANTAGE_PERCENT) / 100;
        }
        return scaled;
    }

    /// @notice Rarity tier derived from a validated power value (1..100).
    function rarityForPower(uint256 power) internal pure returns (Rarity) {
        if (power <= 30) {
            return Rarity.Common;
        }
        if (power <= 60) {
            return Rarity.Rare;
        }
        if (power <= 85) {
            return Rarity.Epic;
        }
        return Rarity.Legendary;
    }

    /// @notice Score awarded to the winner: base 10 plus the effective-power difference in whole points.
    function scoreDelta(uint256 winnerEffectivePower, uint256 loserEffectivePower) internal pure returns (uint256) {
        return BASE_WIN_SCORE + (winnerEffectivePower - loserEffectivePower) / 100;
    }
}
