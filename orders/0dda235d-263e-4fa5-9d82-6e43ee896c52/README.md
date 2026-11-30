# SheetMusicLoans Fuzz Suite\n\n## Property

The invariant suite over six singers and bounded titles:

- S1: for every title, `available + sum(heldBy) == copiesEach`
- S2: `totalHeld(singer) <= 4` for every singer
- S3: `outstanding == sum(totalHeld)` over all singers
- S4: `available(title) <= copiesEach`

Plus: lending then returning the same title restores all state, and lending a fifth score reverts `TooMany`.

## Mutation test

Injected mutation: removed `available[title] -= 1;` from `lend`.\n
Broken invariant: S1 (`available + sum(heldBy) == copiesEach`).\n
Counterexample length: 1 lend call.\n
## Original

The unmutated contract passes `forge test`.