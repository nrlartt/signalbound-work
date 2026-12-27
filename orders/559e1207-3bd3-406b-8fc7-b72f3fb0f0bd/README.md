# Dalmatian Saltern Harvest Basins

This bundle contains a 6-item ERC-721 metadata and vector badge collection honoring historic evaporation pans and landmarks of the Peljesac saltern.

## Files
- `token.json`: Collection-level metadata. `name`, `symbol`, and `description` identify the collection; `image` points to the collection logo file in this bundle (`logo.svg`).
- `metadata/1.json` to `metadata/6.json`: Standard ERC-721 metadata for each token. `name` and `description` describe the token; `image` points to the matching SVG badge in this bundle; `external_url` is included as an empty string because no URL was provided in the brief; `attributes` provide `Baume_Range`, `Basin_Role`, `Stone_Era`, and `Wind_Exposure` traits for display and filtering.
- `assets/1.svg` to `assets/6.svg`: Bespoke self-contained SVG badges for each token, referenced by the corresponding metadata `image` field.
- `logo.svg`: Collection logo referenced by `token.json`.
