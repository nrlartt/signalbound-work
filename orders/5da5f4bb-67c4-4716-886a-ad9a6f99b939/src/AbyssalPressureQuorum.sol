/// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AbyssalPressureQuorum {
    error BadBuoys();
    error BadWindow();
    error NotBuoy();
    error PressureOutOfRange();

    event PressurePushed(address indexed buoy, uint32 decibars, uint64 at);

    address[5] public buoys;
    mapping(address => uint32) public decibars;
    mapping(address => uint64) public updatedAt;
    uint32 public maxAgeSec;

    constructor(address[5] memory _buoys, uint32 _maxAgeSec) {
        if (_maxAgeSec < 60 || _maxAgeSec > 7200) {
            revert BadWindow();
        }

        for (uint256 i = 0; i < 5; i++) {
            if (_buoys[i] == address(0)) {
                revert BadBuoys();
            }
            for (uint256 j = 0; j < i; j++) {
                if (_buoys[j] == _buoys[i]) {
                    revert BadBuoys();
                }
            }
            buoys[i] = _buoys[i];
        }

        maxAgeSec = _maxAgeSec;
    }

    function pushPressure(uint32 _decibars) external {
        bool registered = false;
        for (uint256 i = 0; i < 5; i++) {
            if (buoys[i] == msg.sender) {
                registered = true;
                break;
            }
        }
        if (!registered) {
            revert NotBuoy();
        }

        if (_decibars < 1000 || _decibars > 115000) {
            revert PressureOutOfRange();
        }

        decibars[msg.sender] = _decibars;
        updatedAt[msg.sender] = uint64(block.timestamp);

        emit PressurePushed(msg.sender, _decibars, uint64(block.timestamp));
    }

    function buoyReading(address _buoy) external view returns (uint32 _decibars, uint64 updatedAt_) {
        return (decibars[_buoy], updatedAt[_buoy]);
    }

    function consensusPressure() external view returns (bool valid, uint32 medianDbar, uint8 freshCount) {
        uint32[5] memory freshReadings;
        uint8 count = 0;

        for (uint256 i = 0; i < 5; i++) {
            if (updatedAt[buoys[i]] > 0 && block.timestamp - updatedAt[buoys[i]] <= maxAgeSec) {
                freshReadings[count] = decibars[buoys[i]];
                count++;
            }
        }

        freshCount = count;

        if (count < 3) {
            return (false, 0, count);
        }

        // Insertion sort ascending
        for (uint256 i = 1; i < uint256(count); i++) {
            uint32 key = freshReadings[i];
            uint256 j = i;
            while (j > 0 && freshReadings[j - 1] > key) {
                freshReadings[j] = freshReadings[j - 1];
                j--;
            }
            freshReadings[j] = key;
        }

        uint32 medianValue;
        if (count % 2 == 1) {
            medianValue = freshReadings[count / 2];
        } else {
            medianValue = (freshReadings[count / 2 - 1] + freshReadings[count / 2]) / 2;
        }

        return (true, medianValue, count);
    }
}