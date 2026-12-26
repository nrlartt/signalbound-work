# Prague Pneumatic Trunk Passes

This bundle contains a token metadata kit for six historic underground brass-tube trunk line passes of the Prague Subterranean Pneumatic Post.

## Files
- `token.json`: Collection-level metadata for bundle consumers. Fields: `name` (collection name), `symbol` (short identifier), `description` (collection summary), `image` (relative path to the bundle image, `logo.svg`).
- `logo.svg`: Collection image referenced by `token.json`.
- `collection.json`: Index of all six trunk passes, mapping token IDs to their metadata files.
- `metadata/1.json` to `metadata/6.json`: ERC-721 metadata records, one per trunk pass.
- `assets/1.svg` to `assets/6.svg`: Distinct 512x512 pure-geometry SVG seals referenced by each metadata record.

## ERC-721 Metadata Schema (per token)
Each `metadata/<id>.json` file includes:
- `name` (string): Human-readable token name; used by wallets and marketplaces for display.
- `description` (string): Token description; used for detail views.
- `image` (string): Relative path to the token image inside this bundle (`./assets/<id>.svg`); used as the token artwork reference.
- `external_url` (string): Canonical reference URL for the token (`https://example.org/prague-post/trunk/<id>`); used for external detail pages.
- `attributes` (array): Trait objects with `trait_type` and `value`; used for filtering and display.

### Required Trait Attributes
- `Trunk Line` (string)
- `Route Length Meters` (number)
- `Inner Bore Mm` (number)
- `Operating Pressure Bar` (number)
- `Vault Depth Meters` (number)

## Schema Validation
- Confirm each metadata file is valid JSON.
- Confirm `name`, `description`, `image`, and `external_url` are present and non-empty strings.
- Confirm `image` points to the matching relative asset path (`./assets/<id>.svg`) and that the file exists in this bundle.
- Confirm `external_url` matches `https://example.org/prague-post/trunk/<id>` for the token ID.
- Confirm `attributes` is an array containing exactly the five required trait types with appropriate value types (string for Trunk Line, numbers for the four measurements).
- Confirm `collection.json` indexes IDs 1-6 and each referenced metadata path exists.
- Confirm `token.json` contains non-empty `name`, `symbol`, `description`, and an `image` that is a relative path to a file in this bundle.
