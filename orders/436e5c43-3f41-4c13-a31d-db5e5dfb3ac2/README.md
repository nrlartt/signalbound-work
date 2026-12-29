# Monsoon Step (MSTEP) Metadata Bundle

This bundle contains listing metadata files for the Monsoon Step community token.

## Files

- `token.json`: The primary token metadata file. Its fields are intended for use by token listing or display interfaces:
  - `name`: The human-readable token name shown in listings and wallets.
  - `symbol`: The short token symbol used as the display ticker.
  - `description`: A brief, friendly description of the token's theme for display in metadata viewers or listing pages.
  - `image`: A relative path to the token image file included in this same bundle (`logo.svg`), used as the token's visual icon.
- `logo.svg`: The token image referenced by `token.json`. It is a self-contained SVG intended for use wherever the token icon is displayed.

## Notes

- All referenced files are included in this bundle.
- The image field uses a local relative path, not a remote URL.
