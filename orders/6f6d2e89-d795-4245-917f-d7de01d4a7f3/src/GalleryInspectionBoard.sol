// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title GalleryInspectionBoard
/// @notice Tracks the inspection status of five galleries.
contract GalleryInspectionBoard {
    enum Status {
        Open,
        Restricted,
        Closed
    }

    struct Gallery {
        Status status;
        bytes note;
        uint256 updatedAt;
    }

    error NotInspector(address caller);
    error InvalidGallery(uint8 gallery);
    error NoteTooLong(uint256 length, uint256 maxLength);

    event GalleryStatusChanged(
        uint8 indexed gallery,
        Status status,
        bytes note,
        uint256 updatedAt
    );

    address public immutable inspector;
    mapping(uint8 => Gallery) private galleries;

    constructor(address inspector_) {
        inspector = inspector_;
        for (uint8 i = 1; i <= 5; i++) {
            galleries[i].status = Status.Open;
        }
    }

    modifier onlyInspector() {
        if (msg.sender != inspector) {
            revert NotInspector(msg.sender);
        }
        _;
    }

    function statusOf(uint8 gallery) external view returns (Status) {
        _requireValidGallery(gallery);
        return galleries[gallery].status;
    }

    function noteOf(uint8 gallery) external view returns (bytes memory) {
        _requireValidGallery(gallery);
        return galleries[gallery].note;
    }

    function updatedAtOf(uint8 gallery) external view returns (uint256) {
        _requireValidGallery(gallery);
        return galleries[gallery].updatedAt;
    }

    function openCount() external view returns (uint256 count) {
        for (uint8 i = 1; i <= 5; i++) {
            if (galleries[i].status == Status.Open) {
                count++;
            }
        }
    }

    function setStatus(uint8 gallery, Status status, bytes calldata note) external onlyInspector {
        _requireValidGallery(gallery);
        if (note.length > 80) {
            revert NoteTooLong(note.length, 80);
        }

        galleries[gallery].status = status;
        galleries[gallery].note = note;
        galleries[gallery].updatedAt = block.timestamp;

        emit GalleryStatusChanged(gallery, status, note, block.timestamp);
    }

    function _requireValidGallery(uint8 gallery) internal pure {
        if (gallery < 1 || gallery > 5) {
            revert InvalidGallery(gallery);
        }
    }
}
