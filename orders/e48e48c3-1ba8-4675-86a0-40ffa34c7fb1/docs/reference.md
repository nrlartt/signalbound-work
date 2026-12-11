# OrganRoll function reference

## addTune

Inputs: title as bytes32, notes as bytes calldata.

Output: id as uint256, starting from 1.

Reverts: NotOrganist if the caller is not the organist; BadLength if notes are empty or longer than 256 bytes; BadNote if any byte is not a piano key (0-87) or a rest (255).

## reviseTune

Inputs: id as uint256, notes as bytes calldata.

Output: none.

Reverts: UnknownTune if the id does not exist; Retired if the tune is already retired; NotOrganist if the caller is not the organist; BadLength if notes are empty or longer than 256 bytes; BadNote if any byte is not a piano key (0-87) or a rest (255).

Effect: replaces the notes and raises the version. Versions start at 1.

## retireTune

Inputs: id as uint256.

Output: none.

Reverts: UnknownTune if the id does not exist; NotOrganist if the caller is not the organist.

Effect: marks the tune as retired.

## tuneOf

Inputs: id as uint256.

Outputs: title as bytes32, length as uint16, version as uint256, retired as bool.

Reverts: none documented.

## notesOf

Inputs: id as uint256.

Output: notes as bytes.

Reverts: none documented.

## transposed

Inputs: id as uint256, shift as int8.

Output: notes as bytes, with every non-rest note moved by shift.

Reverts: OutOfKeys if any result leaves the piano-key range 0-87; UnknownTune if the id does not exist.

Rest notes (255) are not moved.

## tuneCount

Inputs: none.

Output: count as uint256.

Reverts: none documented.