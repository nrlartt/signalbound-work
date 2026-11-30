// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SectionRoll
 * @dev Attendance tracking for a choir rehearsal series with four sections.
 * Sections: 1 soprano, 2 alto, 3 tenor, 4 bass.
 */
contract SectionRoll {
    address public director;
    uint8 public rehearsals;

    mapping(address => uint8) public sectionOf;
    mapping(address => bool) public isMember;
    mapping(address => uint8) public attendedCount;
    mapping(uint8 => mapping(address => bool)) public present;
    mapping(uint8 => uint256) public sectionSize;
    mapping(uint8 => uint256) public presentCountMap;

    event Joined(address indexed member, uint8 section);
    event Moved(address indexed member, uint8 oldSection, uint8 newSection);
    event Marked(uint8 indexed rehearsal, address indexed singer);

    error BadCount();
    error BadSection();
    error AlreadyMember();
    error NotMember(address singer);
    error NotDirector();
    error BadRehearsal();

    /**
     * @param director_ The address authorized to mark attendance.
     * @param rehearsals_ Number of rehearsals in the series, 1..40.
     */
    constructor(address director_, uint8 rehearsals_) {
        if (rehearsals_ == 0 || rehearsals_ > 40) {
            revert BadCount();
        }
        director = director_;
        rehearsals = rehearsals_;
    }

    /**
     * @param section Section to join: 1 soprano, 2 alto, 3 tenor, 4 bass.
     */
    function join(uint8 section) external {
        if (section < 1 || section > 4) {
            revert BadSection();
        }
        if (isMember[msg.sender]) {
            revert AlreadyMember();
        }
        isMember[msg.sender] = true;
        sectionOf[msg.sender] = section;
        sectionSize[section]++;
        emit Joined(msg.sender, section);
    }

    /**
     * @param section New section: 1 soprano, 2 alto, 3 tenor, 4 bass.
     */
    function changeSection(uint8 section) external {
        if (section < 1 || section > 4) {
            revert BadSection();
        }
        if (!isMember[msg.sender]) {
            revert BadSection();
        }
        uint8 oldSection = sectionOf[msg.sender];
        if (oldSection == section) {
            return;
        }
        sectionSize[oldSection]--;
        sectionSize[section]++;
        sectionOf[msg.sender] = section;
        emit Moved(msg.sender, oldSection, section);
    }

    /**
     * @param rehearsal Rehearsal number, 1..rehearsals.
     * @param singers Members to mark present.
     */
    function markPresent(uint8 rehearsal, address[] calldata singers) external {
        if (msg.sender != director) {
            revert NotDirector();
        }
        if (rehearsal < 1 || rehearsal > rehearsals) {
            revert BadRehearsal();
        }
        for (uint256 i = 0; i < singers.length; i++) {
            address singer = singers[i];
            if (!isMember[singer]) {
                revert NotMember(singer);
            }
            if (!present[rehearsal][singer]) {
                present[rehearsal][singer] = true;
                attendedCount[singer]++;
                presentCountMap[rehearsal]++;
                emit Marked(rehearsal, singer);
            }
        }
    }

    /**
     * @return Total rehearsals the singer was marked present for.
     */
    function attended(address singer) external view returns (uint8) {
        return attendedCount[singer];
    }

    /**
     * @return Number of distinct singers marked present for this rehearsal.
     */
    function presentCount(uint8 rehearsal) external view returns (uint256) {
        return presentCountMap[rehearsal];
    }
}
