// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CarvingAdoption
/// @notice Sponsorship register for a fictional stepwell conservation trust.
/// @dev The contract holds no ETH and issues no token.
contract CarvingAdoption {
    /// @notice Address of the conservation trust.
    address public immutable trust;

    /// @notice Fixed adoption term.
    uint256 public constant TERM = 365 days;

    /// @notice Window at the end of a term during which renewal is allowed.
    uint256 public constant RENEWAL_WINDOW = 30 days;

    /// @notice Maximum number of active adoptions per address.
    uint256 public constant MAX_ACTIVE = 3;

    struct Carving {
        uint8 level;
        bytes32 label;
        address adopter;
        uint256 expiry;
        bool listed;
    }

    /// @notice Carving records by id.
    mapping(uint256 => Carving) public carvings;

    /// @notice Total number of carvings listed.
    uint256 public carvingCount;

    /// @notice Number of active (non-lapsed) adoptions per address.
    mapping(address => uint256) public activeAdoptions;

    /// @dev Tracks carving ids held by each adopter for expiry cleanup.
    mapping(address => uint256[]) internal _userCarvings;

    error NotTrust();
    error InvalidLevel();
    error CarvingNotFound();
    error AlreadyAdopted();
    error TooManyActive();
    error NotAdopter();
    error NotInRenewalWindow();

    /// @notice Emitted when the trust lists a new carving.
    /// @param id The carving id.
    /// @param level The carving level (1-7).
    /// @param label The short carving label.
    event CarvingListed(uint256 indexed id, uint8 level, bytes32 label);

    /// @notice Emitted when a carving is adopted.
    /// @param id The carving id.
    /// @param adopter The adopter address.
    /// @param expiry The adoption expiry timestamp.
    event Adopted(uint256 indexed id, address indexed adopter, uint256 expiry);

    /// @notice Emitted when an adoption is renewed.
    /// @param id The carving id.
    /// @param adopter The adopter address.
    /// @param newExpiry The new expiry timestamp.
    event Renewed(uint256 indexed id, address indexed adopter, uint256 newExpiry);

    /// @param trust_ The trust address.
    constructor(address trust_) {
        trust = trust_;
    }

    modifier onlyTrust() {
        if (msg.sender != trust) revert NotTrust();
        _;
    }

    /// @notice Lists a new stone carving.
    /// @param level The carving level, from 1 to 7.
    /// @param label A short label for the carving.
    /// @return id The id of the newly listed carving.
    function listCarving(uint8 level, bytes32 label) external onlyTrust returns (uint256 id) {
        if (level < 1 || level > 7) revert InvalidLevel();
        id = carvingCount;
        carvingCount++;
        carvings[id] = Carving({level: level, label: label, adopter: address(0), expiry: 0, listed: true});
        emit CarvingListed(id, level, label);
    }

    /// @notice Adopts an unadopted or lapsed carving for a fixed term.
    /// @param id The carving id.
    function adopt(uint256 id) external {
        Carving storage c = carvings[id];
        if (!c.listed) revert CarvingNotFound();
        if (c.adopter != address(0) && block.timestamp < c.expiry) revert AlreadyAdopted();

        // If the target carving is lapsed, clear its previous adopter record.
        if (c.adopter != address(0) && block.timestamp >= c.expiry) {
            _removeAdoption(c.adopter, id);
            c.adopter = address(0);
            c.expiry = 0;
        }

        // Recompute/clean the caller's expired adoptions before enforcing the limit.
        _cleanExpired(msg.sender);

        if (activeAdoptions[msg.sender] >= MAX_ACTIVE) revert TooManyActive();

        c.adopter = msg.sender;
        c.expiry = block.timestamp + TERM;
        activeAdoptions[msg.sender]++;
        _userCarvings[msg.sender].push(id);
        emit Adopted(id, msg.sender, c.expiry);
    }

    /// @notice Renews an adoption during the final 30 days of its term.
    /// @param id The carving id.
    function renew(uint256 id) external {
        Carving storage c = carvings[id];
        if (!c.listed) revert CarvingNotFound();
        if (c.adopter != msg.sender) revert NotAdopter();
        if (block.timestamp >= c.expiry) revert NotInRenewalWindow();
        if (c.expiry - block.timestamp > RENEWAL_WINDOW) revert NotInRenewalWindow();
        c.expiry += TERM;
        emit Renewed(id, msg.sender, c.expiry);
    }

    /// @notice Returns the current adopter, or the zero address when unadopted or lapsed.
    /// @param id The carving id.
    /// @return adopter The current adopter address, or address(0).
    function currentAdopter(uint256 id) external view returns (address adopter) {
        Carving storage c = carvings[id];
        if (!c.listed) return address(0);
        if (c.adopter == address(0)) return address(0);
        if (block.timestamp >= c.expiry) return address(0);
        return c.adopter;
    }

    /// @dev Removes a specific adoption record for a user if present.
    function _removeAdoption(address user, uint256 id) internal {
        uint256[] storage ids = _userCarvings[user];
        uint256 length = ids.length;
        for (uint256 i = 0; i < length; i++) {
            if (ids[i] == id) {
                ids[i] = ids[length - 1];
                ids.pop();
                if (activeAdoptions[user] > 0) {
                    activeAdoptions[user]--;
                }
                return;
            }
        }
        // Not found: already cleaned; do not decrement again.
    }

    /// @dev Cleans expired adoption records for a user so active counts reflect expiry.
    function _cleanExpired(address user) internal {
        uint256[] storage ids = _userCarvings[user];
        uint256 i = 0;
        while (i < ids.length) {
            uint256 carvingId = ids[i];
            Carving storage c = carvings[carvingId];
            bool expired = c.adopter != user || block.timestamp >= c.expiry;
            if (expired) {
                if (c.adopter == user && block.timestamp >= c.expiry) {
                    c.adopter = address(0);
                    c.expiry = 0;
                }
                ids[i] = ids[ids.length - 1];
                ids.pop();
                if (activeAdoptions[user] > 0) {
                    activeAdoptions[user]--;
                }
            } else {
                i++;
            }
        }
    }
}
