# OrganRoll errors

## NotOrganist

Cause: a caller who is not the organist attempted an organist-only operation such as addTune, reviseTune or retireTune.

Correct client response: confirm the calling account is the deployer organist before retrying.

## BadNote

Cause: a note byte was neither a piano key (0-87) nor a rest (255). The error reports the index of the offending byte and its value.

Correct client response: inspect the reported index, replace the invalid byte with a valid note or rest, and resubmit.

## BadLength

Cause: the notes array was empty or contained more than 256 bytes. Valid lengths are 1 to 256 bytes inclusive.

Correct client response: provide between 1 and 256 note bytes.

## UnknownTune

Cause: the supplied id does not correspond to an existing tune.

Correct client response: use tuneCount or tuneOf to obtain a valid id before calling reviseTune, retireTune, notesOf or transposed.

## Retired

Cause: reviseTune was called on a tune that has already been retired.

Correct client response: do not revise a retired tune; add a new tune with addTune if a replacement is needed.

## OutOfKeys

Cause: transposed produced a non-rest note outside the piano-key range 0-87 after applying the shift. The error reports the index of the offending note.

Correct client response: choose a smaller shift or edit the tune so every non-rest note stays within 0-87 after transposition.