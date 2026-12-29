// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract QanatShaftArchive {
    address public chiefSurveyor;
    mapping(address => bool) public inspectors;

    struct Report {
        bytes8 code;
        uint256 shaftNumber;
        uint256 depth;
        uint256 flow;
        uint8 grade;
        address reporter;
        uint256 timestamp;
    }

    Report[] private _reports;

    mapping(bytes8 => mapping(uint256 => uint256)) private _latestIndex;
    mapping(bytes8 => mapping(uint256 => bool)) private _hasLatest;

    event ReportFiled(bytes8 indexed code, uint256 indexed shaftNumber, uint256 depth, uint256 flow, uint8 grade, address reporter);
    event InspectorAdded(address indexed inspector);
    event InspectorRemoved(address indexed inspector);

    error NotAuthorized();
    error EmptyCode();
    error InvalidDepth();
    error InvalidFlow();
    error InvalidGrade();
    error NoReport();

    constructor() {
        chiefSurveyor = msg.sender;
    }

    modifier onlyChief() {
        if (msg.sender != chiefSurveyor) revert NotAuthorized();
        _;
    }

    modifier onlyInspectorOrChief() {
        if (msg.sender != chiefSurveyor && !inspectors[msg.sender]) revert NotAuthorized();
        _;
    }

    function addInspector(address inspector) external onlyChief {
        inspectors[inspector] = true;
        emit InspectorAdded(inspector);
    }

    function removeInspector(address inspector) external onlyChief {
        inspectors[inspector] = false;
        emit InspectorRemoved(inspector);
    }

    function fileReport(bytes8 code, uint256 shaftNumber, uint256 depth, uint256 flow, uint8 grade) external onlyInspectorOrChief {
        if (code == bytes8(0)) revert EmptyCode();
        if (depth == 0 || depth > 300) revert InvalidDepth();
        if (flow > 2000) revert InvalidFlow();
        if (grade < 1 || grade > 4) revert InvalidGrade();

        Report memory r = Report({
            code: code,
            shaftNumber: shaftNumber,
            depth: depth,
            flow: flow,
            grade: grade,
            reporter: msg.sender,
            timestamp: block.timestamp
        });
        _reports.push(r);
        uint256 idx = _reports.length - 1;
        _latestIndex[code][shaftNumber] = idx;
        _hasLatest[code][shaftNumber] = true;

        emit ReportFiled(code, shaftNumber, depth, flow, grade, msg.sender);
    }

    function reportCount() external view returns (uint256) {
        return _reports.length;
    }

    function reportAt(uint256 index) external view returns (Report memory) {
        return _reports[index];
    }

    function latestReport(bytes8 code, uint256 shaftNumber) external view returns (Report memory) {
        if (!_hasLatest[code][shaftNumber]) revert NoReport();
        return _reports[_latestIndex[code][shaftNumber]];
    }
}
