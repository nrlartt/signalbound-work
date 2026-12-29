// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SalarSurveyBadge
/// @notice Immutable, zero-admin ERC-721-style survey badge for Salar de Uyuni expeditions.
contract SalarSurveyBadge {
    enum TransectZone { HexagonCore, IslaIncahuasi, BrineWellField }

    struct Badge {
        TransectZone transectZone;
        uint256 elevationMeters;
        bool mirrorSeasonFlag;
    }

    uint256 public constant CAP = 3000;

    uint256 public totalSupply;
    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => address) public getApproved;
    mapping(address => mapping(address => bool)) public isApprovedForAll;
    mapping(uint256 => Badge) public badges;
    mapping(uint256 => bytes32[]) private _trail;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);
    event BadgeMinted(uint256 indexed tokenId, address indexed to, TransectZone transectZone, uint256 elevationMeters, bool mirrorSeasonFlag);
    event CheckpointAppended(uint256 indexed tokenId, bytes32 checkpointHash);

    error CapExceeded();
    error NotOwnerOrApproved();
    error ZeroAddress();
    error NonexistentToken();
    error AlreadyMinted();

    function mint(TransectZone transectZone, uint256 elevationMeters, bool mirrorSeasonFlag) external returns (uint256 tokenId) {
        if (totalSupply >= CAP) revert CapExceeded();
        tokenId = ++totalSupply;
        ownerOf[tokenId] = msg.sender;
        balanceOf[msg.sender]++;
        badges[tokenId] = Badge(transectZone, elevationMeters, mirrorSeasonFlag);
        emit Transfer(address(0), msg.sender, tokenId);
        emit BadgeMinted(tokenId, msg.sender, transectZone, elevationMeters, mirrorSeasonFlag);
    }

    function appendCheckpoint(uint256 tokenId, bytes32 checkpointHash) external {
        if (ownerOf[tokenId] == address(0)) revert NonexistentToken();
        if (ownerOf[tokenId] != msg.sender && !isApprovedForAll[ownerOf[tokenId]][msg.sender] && getApproved[tokenId] != msg.sender) revert NotOwnerOrApproved();
        _trail[tokenId].push(checkpointHash);
        emit CheckpointAppended(tokenId, checkpointHash);
    }

    function trailLength(uint256 tokenId) external view returns (uint256) {
        return _trail[tokenId].length;
    }

    function trailAt(uint256 tokenId, uint256 index) external view returns (bytes32) {
        return _trail[tokenId][index];
    }

    function approve(address to, uint256 tokenId) external {
        address owner = ownerOf[tokenId];
        if (owner == address(0)) revert NonexistentToken();
        if (msg.sender != owner && !isApprovedForAll[owner][msg.sender]) revert NotOwnerOrApproved();
        getApproved[tokenId] = to;
        emit Approval(owner, to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) external {
        isApprovedForAll[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function transferFrom(address from, address to, uint256 tokenId) public {
        if (to == address(0)) revert ZeroAddress();
        address owner = ownerOf[tokenId];
        if (owner == address(0)) revert NonexistentToken();
        if (owner != from) revert NotOwnerOrApproved();
        if (msg.sender != owner && !isApprovedForAll[owner][msg.sender] && getApproved[tokenId] != msg.sender) revert NotOwnerOrApproved();
        delete getApproved[tokenId];
        balanceOf[from]--;
        balanceOf[to]++;
        ownerOf[tokenId] = to;
        emit Transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        transferFrom(from, to, tokenId);
    }
}
