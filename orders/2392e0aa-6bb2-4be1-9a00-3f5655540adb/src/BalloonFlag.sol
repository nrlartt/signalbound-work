// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title BalloonFlag
/// @notice A minimal daily flight flag controlled by its deployer.
contract BalloonFlag {
    address public operator;
    bool public flying;
    uint256 public changes;

    error NotOperator(address caller);

    event FlagChanged(bool flying);

    constructor() {
        operator = msg.sender;
    }

    function setFlying(bool flying_) external {
        if (msg.sender != operator) {
            revert NotOperator(msg.sender);
        }

        if (flying == flying_) {
            return;
        }

        flying = flying_;
        unchecked {
            ++changes;
        }
        emit FlagChanged(flying);
    }

    receive() external payable {
        revert();
    }

    fallback() external payable {
        revert();
    }
}
