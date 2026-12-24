# Token Bundle Schema

- **token.json**: ERC-721 metadata entry with `name`, `symbol`, `description`, and `image` (relative path to an asset in this bundle).
- **logo.svg**: Self-contained vector badge (no `<script>`, no event attributes, no external references).
- **README.md**: Documents where each field is meant to be used.

## Validation
- `image` must never be a remote URL; it must name a file inside this same bundle.
- JSON must parse without error.
- `name`, `symbol`, `description` must be non-empty strings.

## Files shipped
- `token.json` — base metadata
- `logo.svg` — vector badge
- `README.md` — schema documentation