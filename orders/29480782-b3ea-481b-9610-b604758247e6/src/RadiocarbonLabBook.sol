// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RadiocarbonLabBook {
    address public labDirector;

    enum Material { None, Charcoal, Bone, Wood, Shell }

    struct Sample {
        bytes12 code;
        uint8 material;
        bool pretreated;
        bool rejected;
    }

    struct Revision {
        uint256 age;
        uint256 uncertainty;
        address analyst;
        uint256 submittedAt;
        uint256 previousRevision;
    }

    uint256 public sampleCount;
    mapping(uint256 => Sample) public samples;
    mapping(bytes12 => uint256) public sampleIdByCode;
    mapping(uint256 => Revision[]) internal revisions;
    mapping(address => bool) public authorisedAnalysts;

    error NotLabDirector();
    error InvalidMaterial();
    error DuplicateCode();
    error UnknownSample();
    error AlreadyPretreated();
    error AlreadyRejected();
    error NotPretreated();
    error RejectedSample();
    error NotAuthorisedAnalyst();
    error InvalidAge();
    error InvalidUncertainty();

    event SampleRegistered(uint256 indexed sampleId, bytes12 code, uint8 material);
    event PretreatmentComplete(uint256 indexed sampleId);
    event SampleRejected(uint256 indexed sampleId);
    event AnalystAuthorised(address indexed analyst, bool authorised);
    event ResultSubmitted(uint256 indexed sampleId, uint256 indexed revisionId, uint256 age, uint256 uncertainty);

    constructor() {
        labDirector = msg.sender;
    }

    modifier onlyDirector() {
        if (msg.sender != labDirector) revert NotLabDirector();
        _;
    }

    function registerSample(bytes12 code, uint8 material) external onlyDirector returns (uint256 sampleId) {
        if (material < 1 || material > 4) revert InvalidMaterial();
        if (sampleIdByCode[code] != 0) revert DuplicateCode();
        sampleCount++;
        sampleId = sampleCount;
        samples[sampleId] = Sample(code, material, false, false);
        sampleIdByCode[code] = sampleId;
        emit SampleRegistered(sampleId, code, material);
    }

    function markPretreatmentComplete(uint256 sampleId) external onlyDirector {
        Sample storage sample = samples[sampleId];
        if (sample.code == bytes12(0)) revert UnknownSample();
        if (sample.rejected) revert AlreadyRejected();
        if (sample.pretreated) revert AlreadyPretreated();
        sample.pretreated = true;
        emit PretreatmentComplete(sampleId);
    }

    function rejectSample(uint256 sampleId) external onlyDirector {
        Sample storage sample = samples[sampleId];
        if (sample.code == bytes12(0)) revert UnknownSample();
        if (sample.rejected) revert AlreadyRejected();
        sample.rejected = true;
        emit SampleRejected(sampleId);
    }

    function authoriseAnalyst(address analyst, bool authorised) external onlyDirector {
        authorisedAnalysts[analyst] = authorised;
        emit AnalystAuthorised(analyst, authorised);
    }

    function submitResult(uint256 sampleId, uint256 age, uint256 uncertainty) external returns (uint256 revisionId) {
        if (!authorisedAnalysts[msg.sender]) revert NotAuthorisedAnalyst();
        Sample storage sample = samples[sampleId];
        if (sample.code == bytes12(0)) revert UnknownSample();
        if (sample.rejected) revert RejectedSample();
        if (!sample.pretreated) revert NotPretreated();
        if (age > 50000) revert InvalidAge();
        if (uncertainty < 1 || uncertainty > 1000) revert InvalidUncertainty();

        uint256 previous = revisions[sampleId].length == 0 ? 0 : revisions[sampleId].length;
        revisions[sampleId].push(Revision(age, uncertainty, msg.sender, block.timestamp, previous));
        revisionId = revisions[sampleId].length;
        emit ResultSubmitted(sampleId, revisionId, age, uncertainty);
    }

    function getSample(uint256 sampleId) external view returns (Sample memory) {
        if (samples[sampleId].code == bytes12(0)) revert UnknownSample();
        return samples[sampleId];
    }

    function getCurrentRevision(uint256 sampleId) external view returns (Revision memory) {
        if (revisions[sampleId].length == 0) revert UnknownSample();
        return revisions[sampleId][revisions[sampleId].length - 1];
    }

    function getRevisionHistory(uint256 sampleId) external view returns (Revision[] memory) {
        return revisions[sampleId];
    }
}
