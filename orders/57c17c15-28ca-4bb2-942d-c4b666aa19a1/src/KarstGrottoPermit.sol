// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract KarstGrottoPermit {
    uint256 public constant MAX_SUPPLY = 4000;

    enum CavernZone { PivkaSiphon, RekaCanyon, OlmSanctuary }

    struct Permit {
        CavernZone cavernZone;
        uint256 depthMeters;
        uint256 acousticSurveyCount;
        uint256[] surveyTimestamps;
    }

    uint256 public totalMinted;
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => Permit) private _permits;

    error CapExceeded();
    error NotOwner();
    error ZeroAddress();

    event PermitMinted(uint256 indexed tokenId, address indexed owner, CavernZone cavernZone, uint256 depthMeters);
    event SurveyAppended(uint256 indexed tokenId, uint256 timestamp);

    function mint(CavernZone cavernZone, uint256 depthMeters, uint256 acousticSurveyCount) external returns (uint256 tokenId) {
        if (totalMinted >= MAX_SUPPLY) revert CapExceeded();
        tokenId = ++totalMinted;
        ownerOf[tokenId] = msg.sender;
        _permits[tokenId] = Permit({
            cavernZone: cavernZone,
            depthMeters: depthMeters,
            acousticSurveyCount: acousticSurveyCount,
            surveyTimestamps: new uint256[](0)
        });
        emit PermitMinted(tokenId, msg.sender, cavernZone, depthMeters);
    }

    function appendSurvey(uint256 tokenId) external {
        if (ownerOf[tokenId] != msg.sender) revert NotOwner();
        _permits[tokenId].surveyTimestamps.push(block.timestamp);
        _permits[tokenId].acousticSurveyCount++;
        emit SurveyAppended(tokenId, block.timestamp);
    }

    function getPermit(uint256 tokenId) external view returns (CavernZone cavernZone, uint256 depthMeters, uint256 acousticSurveyCount, uint256[] memory surveyTimestamps) {
        Permit storage p = _permits[tokenId];
        return (p.cavernZone, p.depthMeters, p.acousticSurveyCount, p.surveyTimestamps);
    }

    function surveyCount(uint256 tokenId) external view returns (uint256) {
        return _permits[tokenId].surveyTimestamps.length;
    }
}
