// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;



contract LostProperty {
    address public office;

    uint256 public itemCount;
    uint256 public waitingCount;

    struct Item {
        string description;
        uint8 kind;
        uint8 state;
        address claimant;
    }

    mapping(uint256 => Item) public items;

    error BadText();
    error BadKind();
    error NotFound();
    error NotOffice();
    error NotClaimed();

    event Reported(uint256 indexed id, uint8 kind);
    event Claimed(uint256 indexed id, address indexed by);
    event HandedOver(uint256 indexed id);

    constructor() {
        office = msg.sender;
    }

    function report(string calldata description, uint8 kind) external returns (uint256) {
        if (bytes(description).length < 1 || bytes(description).length > 60) {
            revert BadText();
        }
        if (kind > 3) {
            revert BadKind();
        }

        itemCount += 1;
        items[itemCount] = Item({
            description: description,
            kind: kind,
            state: 0,
            claimant: address(0)
        });
        waitingCount += 1;

        emit Reported(itemCount, kind);
        return itemCount;
    }

    function claim(uint256 id) external {
        Item storage item = items[id];
        if (item.state != 0) {
            revert NotFound();
        }

        item.state = 1;
        item.claimant = msg.sender;
        waitingCount -= 1;

        emit Claimed(id, msg.sender);
    }

    function handOver(uint256 id) external {
        if (msg.sender != office) {
            revert NotOffice();
        }

        Item storage item = items[id];
        if (item.state != 1) {
            revert NotClaimed();
        }

        item.state = 2;

        emit HandedOver(id);
    }

    function itemOf(uint256 id) external view returns (string memory description, uint8 kind, uint8 state, address claimant) {
        Item storage item = items[id];
        return (item.description, item.kind, item.state, item.claimant);
    }
}