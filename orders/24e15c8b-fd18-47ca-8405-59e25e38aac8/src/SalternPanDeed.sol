// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract SalternPanDeed {
    enum BasinTier { Warming, Gypsum, Crystallizer }

    struct Deed {
        BasinTier basinTier;
        uint256 limestoneAreaSqm;
        uint256 harvestKg;
    }

    uint256 public constant MAX_SUPPLY = 5000;
    uint256 public totalSupply;

    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => Deed) public deeds;
    mapping(uint256 => mapping(uint256 => uint256)) public seasonalHarvestKg;

    event DeedMinted(uint256 indexed tokenId, address indexed to, BasinTier basinTier, uint256 limestoneAreaSqm);
    event HarvestEndorsed(uint256 indexed tokenId, uint256 indexed season, uint256 kg, uint256 totalHarvestKg);

    error CapReached();
    error NotOwner();
    error ZeroAddress();
    error InvalidToken();

    function mint(address to, BasinTier basinTier, uint256 limestoneAreaSqm) external returns (uint256 tokenId) {
        if (to == address(0)) revert ZeroAddress();
        if (totalSupply >= MAX_SUPPLY) revert CapReached();
        tokenId = ++totalSupply;
        ownerOf[tokenId] = to;
        balanceOf[to]++;
        deeds[tokenId] = Deed(basinTier, limestoneAreaSqm, 0);
        emit DeedMinted(tokenId, to, basinTier, limestoneAreaSqm);
    }

    function endorseHarvest(uint256 tokenId, uint256 season, uint256 kg) external {
        if (ownerOf[tokenId] == address(0)) revert InvalidToken();
        if (ownerOf[tokenId] != msg.sender) revert NotOwner();
        seasonalHarvestKg[tokenId][season] += kg;
        deeds[tokenId].harvestKg += kg;
        emit HarvestEndorsed(tokenId, season, kg, deeds[tokenId].harvestKg);
    }

    function getDeed(uint256 tokenId) external view returns (Deed memory) {
        if (ownerOf[tokenId] == address(0)) revert InvalidToken();
        return deeds[tokenId];
    }

    function getSeasonalHarvest(uint256 tokenId, uint256 season) external view returns (uint256) {
        if (ownerOf[tokenId] == address(0)) revert InvalidToken();
        return seasonalHarvestKg[tokenId][season];
    }
}
