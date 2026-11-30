# SectionRoll

Attendance tracking for a choir rehearsal series with four sections.

## Section numbering

- 1 — soprano
- 2 — alto
- 3 — tenor
- 4 — bass

## Constructor

`SectionRoll(address director, uint8 rehearsals)` — `rehearsals` must be between 1 and 40 inclusive, otherwise `BadCount` reverts.

## Functions

- `join(uint8 section)` — puts the caller in the given section (1–4). `BadSection` for out-of-range sections, `AlreadyMember` if already joined.
- `changeSection(uint8 section)` — moves the caller to another section, updating both section sizes.
- `markPresent(uint8 rehearsal, address[] calldata singers)` — director only. Marks each singer present for the rehearsal. `NotDirector`, `BadRehearsal`, `NotMember(address)` as applicable.

## Duplicate rule

Marking the same singer twice for one rehearsal is ignored rather than double-counted: the singer's `attended` count and the rehearsal's `presentCount` each increase only once per rehearsal.

## Views

- `sectionOf(address)` → section number
- `attended(address)` → number of rehearsals attended
- `presentCount(uint8 rehearsal)` → distinct singers present
- `sectionSize(uint8)` → members in a section
