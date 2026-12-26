# Atacama Cloud-Catcher Field Stations

## Files
- `token.json`: Bundle-level token metadata (name, symbol, description, image).
- `metadata/1.json`–`metadata/6.json`: ERC-721 metadata for token IDs 1–6 (Alto Patache, Cerro Moreno, Chungungo, Falda Verde, Paposo, Majada Blanca), each with name, description, image, external_url, and attributes (Elevation_m, Mesh_Type, Mean_Yield_L_m2_day, Coastal_Aspect).
- `assets/1.svg`–`assets/6.svg`: Bespoke vector emblems referenced by the corresponding metadata files.
- `logo.svg`: Bundle-level image referenced by `token.json`.

## Usage
- Use `token.json` for bundle-level token display.
- Use each `metadata/N.json` as the ERC-721 metadata record for token ID N.
- Use each `assets/N.svg` as the emblem image for token ID N.
