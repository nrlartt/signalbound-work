// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;



/**
 * @title ChoreChart
 * @dev A simple on-chain points chart for chores. The deployer is the parent.
 * Parents add children and chores; children claim chores; parents approve or
 * reject claims; parents spend points on treats. No ETH and no tokens.
 */
contract ChoreChart {
    // Roles
    address public immutable parent;

    // Children
    struct Child {
        string name;
        uint256 points;
    }
    mapping(address => Child) public children;
    mapping(address => bool) public isChild;
    address[] public childList;

    // Chores
    struct Chore {
        string title;
        uint16 points;
    }
    mapping(uint256 => Chore) public chores;
    uint256 public choreCount;

    // Claims
    uint8 public constant CLAIM_OPEN = 0;
    uint8 public constant CLAIM_APPROVED = 1;
    uint8 public constant CLAIM_REJECTED = 2;

    struct Claim {
        address kid;
        uint256 choreId;
        uint8 state;
        uint64 at;
    }
    mapping(uint256 => Claim) public claims;
    mapping(address => mapping(uint256 => bool)) public hasOpenClaim;
    uint256[] public openClaimIds;
    uint256 public claimCount;

    // Errors
    error NotParent();
    error BadName();
    error AlreadyChild();
    error BadPoints();
    error NotChild();
    error UnknownChore();
    error AlreadyClaimed();
    error NotOpen();
    error NotEnoughPoints();

    // Events
    event ChoreAdded(uint256 indexed id, uint16 points);
    event Claimed(uint256 indexed claimId, address indexed kid);
    event Decided(uint256 indexed claimId, bool approved);
    event Spent(address indexed kid, uint16 points);

    modifier onlyParent() {
        if (msg.sender != parent) revert NotParent();
        _;
    }

    constructor() {
        parent = msg.sender;
    }

    /**
     * @dev Register a child. Callable only by the parent.
     * @param kid The child's address.
     * @param name The child's name, 1-20 bytes.
     */
    function addChild(address kid, string memory name) external onlyParent {
        if (kid == address(0)) revert NotParent();
        if (bytes(name).length < 1 || bytes(name).length > 20) revert BadName();
        if (isChild[kid]) revert AlreadyChild();

        isChild[kid] = true;
        children[kid] = Child({name: name, points: 0});
        childList.push(kid);
    }

    /**
     * @dev Add a chore. Callable only by the parent.
     * @param title The chore title, 1-40 bytes.
     * @param points Points awarded, 1-100.
     * @return The new chore id, starting at 1.
     */
    function addChore(string memory title, uint16 points) external onlyParent returns (uint256) {
        if (bytes(title).length < 1 || bytes(title).length > 40) revert BadPoints();
        if (points < 1 || points > 100) revert BadPoints();

        choreCount += 1;
        chores[choreCount] = Chore({title: title, points: points});
        emit ChoreAdded(choreCount, points);
        return choreCount;
    }

    /**
     * @dev A child claims they completed a chore. One open claim per child per chore.
     * @param choreId The id of the chore.
     */
    function claim(uint256 choreId) external {
        if (!isChild[msg.sender]) revert NotChild();
        if (choreId == 0 || choreId > choreCount) revert UnknownChore();
        if (hasOpenClaim[msg.sender][choreId]) revert AlreadyClaimed();

        claimCount += 1;
        claims[claimCount] = Claim({
            kid: msg.sender,
            choreId: choreId,
            state: CLAIM_OPEN,
            at: uint64(block.timestamp)
        });
        hasOpenClaim[msg.sender][choreId] = true;
        openClaimIds.push(claimCount);

        emit Claimed(claimCount, msg.sender);
    }

    /**
     * @dev Approve an open claim. Adds the chore's points to the child.
     * @param claimId The id of the claim.
     */
    function approve(uint256 claimId) external onlyParent {
        Claim storage c = claims[claimId];
        if (c.state != CLAIM_OPEN) revert NotOpen();

        c.state = CLAIM_APPROVED;
        c.at = uint64(block.timestamp);
        hasOpenClaim[c.kid][c.choreId] = false;
        children[c.kid].points += chores[c.choreId].points;

        emit Decided(claimId, true);
    }

    /**
     * @dev Reject an open claim. No points are added.
     * @param claimId The id of the claim.
     */
    function reject(uint256 claimId) external onlyParent {
        Claim storage c = claims[claimId];
        if (c.state != CLAIM_OPEN) revert NotOpen();

        c.state = CLAIM_REJECTED;
        c.at = uint64(block.timestamp);
        hasOpenClaim[c.kid][c.choreId] = false;

        emit Decided(claimId, false);
    }

    /**
     * @dev Spend a child's points on a treat. Callable only by the parent.
     * @param kid The child's address.
     * @param points Points to deduct.
     * @param reason Description of the treat.
     */
    function spend(address kid, uint16 points, string memory reason) external onlyParent {
        if (!isChild[kid]) revert NotParent();
        if (children[kid].points < points) revert NotEnoughPoints();

        children[kid].points -= points;
        emit Spent(kid, points);
    }

    /**
     * @dev View a child's points balance.
     * @param kid The child's address.
     * @return The child's current points.
     */
    function pointsOf(address kid) external view returns (uint256) {
        return children[kid].points;
    }

    /**
     * @dev View a claim's details.
     * @param claimId The id of the claim.
     */
    function claimOf(uint256 claimId) external view returns (address kid, uint256 choreId, uint8 state, uint64 at) {
        Claim storage c = claims[claimId];
        return (c.kid, c.choreId, c.state, c.at);
    }

    /**
     * @dev List ids of currently open claims.
     * @return Array of open claim ids.
     */
    function openClaims() external view returns (uint256[] memory) {
        return openClaimIds;
    }

    /**
     * @dev View a chore's details.
     * @param choreId The id of the chore.
     */
    function choreOf(uint256 choreId) external view returns (string memory title, uint16 points) {
        Chore storage c = chores[choreId];
        return (c.title, c.points);
    }
}
