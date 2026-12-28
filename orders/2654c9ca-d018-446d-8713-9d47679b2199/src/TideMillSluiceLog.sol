// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title TideMillSluiceLog
/// @notice On-chain log of coastal tide mill sluice operations.
/// @dev Records fill, hold and mill operations performed by the mill keeper.
contract TideMillSluiceLog {
    /// @notice Operation code for filling the pond.
    uint8 public constant OP_FILLING = 1;
    /// @notice Operation code for holding the pond level.
    uint8 public constant OP_HOLDING = 2;
    /// @notice Operation code for milling (driving the wheel).
    uint8 public constant OP_MILLING = 3;

    /// @notice Maximum allowed pond level in centimetres.
    uint16 public constant MAX_POND_LEVEL_CM = 450;
    /// @notice Maximum allowed tide level in centimetres.
    uint16 public constant MAX_TIDE_LEVEL_CM = 700;
    /// @notice Minimum sluice identifier.
    uint8 public constant MIN_SLUICE_ID = 1;
    /// @notice Maximum sluice identifier.
    uint8 public constant MAX_SLUICE_ID = 4;

    /// @notice A recorded sluice operation.
    /// @param sluiceId The sluice identifier (1-4).
    /// @param pondLevelCm The pond level in centimetres at operation time.
    /// @param tideLevelCm The tide level in centimetres at operation time.
    /// @param operationCode The operation: 1 filling, 2 holding, 3 milling.
    /// @param keeper The address that recorded the operation.
    /// @param operatedAt The block timestamp when the operation was recorded.
    struct SluiceOp {
        uint8 sluiceId;
        uint16 pondLevelCm;
        uint16 tideLevelCm;
        uint8 operationCode;
        address keeper;
        uint64 operatedAt;
    }

    /// @notice The address of the mill keeper.
    address public immutable millKeeper;

    /// @notice Stored operations in chronological order.
    SluiceOp[] private _ops;

    /// @notice Emitted when a sluice operation is logged.
    /// @param idx The index of the operation in the log.
    /// @param sluiceId The sluice identifier.
    /// @param operationCode The operation code.
    event SluiceOpLogged(uint256 indexed idx, uint8 indexed sluiceId, uint8 operationCode);

    /// @notice Reverts when the caller is not the mill keeper.
    error OnlyMillKeeper();

    /// @notice Reverts when the sluice identifier is out of range.
    /// @param sluiceId The invalid sluice identifier.
    error InvalidSluiceId(uint8 sluiceId);

    /// @notice Reverts when the pond level exceeds the maximum.
    /// @param pondLevelCm The invalid pond level.
    error PondLevelTooHigh(uint16 pondLevelCm);

    /// @notice Reverts when the tide level exceeds the maximum.
    /// @param tideLevelCm The invalid tide level.
    error TideLevelTooHigh(uint16 tideLevelCm);

    /// @notice Reverts when the operation code is not recognised.
    /// @param operationCode The invalid operation code.
    error InvalidOperationCode(uint8 operationCode);

    /// @notice Reverts when an operation index does not exist.
    /// @param idx The requested index.
    error IndexOutOfBounds(uint256 idx);

    /// @notice Stores the deployer as the mill keeper.
    constructor() {
        millKeeper = msg.sender;
    }

    /// @notice Logs a sluice operation.
    /// @param sluiceId The sluice identifier (1-4).
    /// @param pondLevelCm The pond level in centimetres (0-450).
    /// @param tideLevelCm The tide level in centimetres (0-700).
    /// @param operationCode The operation code: 1 filling, 2 holding, 3 milling.
    function logSluiceOp(
        uint8 sluiceId,
        uint16 pondLevelCm,
        uint16 tideLevelCm,
        uint8 operationCode
    ) external {
        if (msg.sender != millKeeper) {
            revert OnlyMillKeeper();
        }
        if (sluiceId < MIN_SLUICE_ID || sluiceId > MAX_SLUICE_ID) {
            revert InvalidSluiceId(sluiceId);
        }
        if (pondLevelCm > MAX_POND_LEVEL_CM) {
            revert PondLevelTooHigh(pondLevelCm);
        }
        if (tideLevelCm > MAX_TIDE_LEVEL_CM) {
            revert TideLevelTooHigh(tideLevelCm);
        }
        if (operationCode < OP_FILLING || operationCode > OP_MILLING) {
            revert InvalidOperationCode(operationCode);
        }

        uint256 idx = _ops.length;
        _ops.push(
            SluiceOp({
                sluiceId: sluiceId,
                pondLevelCm: pondLevelCm,
                tideLevelCm: tideLevelCm,
                operationCode: operationCode,
                keeper: msg.sender,
                operatedAt: uint64(block.timestamp)
            })
        );

        emit SluiceOpLogged(idx, sluiceId, operationCode);
    }

    /// @notice Returns the total number of recorded operations.
    /// @return count The number of operations in the log.
    function opCount() external view returns (uint256 count) {
        return _ops.length;
    }

    /// @notice Returns the operation at the given index.
    /// @param idx The operation index.
    /// @return op The recorded sluice operation.
    function getOp(uint256 idx) external view returns (SluiceOp memory op) {
        if (idx >= _ops.length) {
            revert IndexOutOfBounds(idx);
        }
        return _ops[idx];
    }

    /// @notice Returns all operations recorded for a given sluice.
    /// @param sluiceId The sluice identifier to filter by.
    /// @return ops The operations recorded for the sluice, in chronological order.
    function opsForSluice(uint8 sluiceId) external view returns (SluiceOp[] memory ops) {
        uint256 total = _ops.length;
        uint256 matchCount = 0;
        for (uint256 i = 0; i < total; i++) {
            if (_ops[i].sluiceId == sluiceId) {
                matchCount++;
            }
        }

        ops = new SluiceOp[](matchCount);
        uint256 j = 0;
        for (uint256 i = 0; i < total; i++) {
            if (_ops[i].sluiceId == sluiceId) {
                ops[j] = _ops[i];
                j++;
            }
        }
    }
}
