# Independent verification

OBSERVATION: ponder.config.ts declares chain id 11155111, address 0xfff9976782d46cc05630d1f6ebab18b2324d6b14, and startBlock 12460000 (source: ponder.config.ts:6-8).
OBSERVATION: abis/Tracked.ts declares Withdrawal(address indexed src, uint256 wad) and Transfer(address indexed src, address indexed dst, uint256 wad) (source: abis/Tracked.ts:1-28).
OBSERVATION: ponder.schema.ts defines withdrawals and transfers tables with the expected event fields (source: ponder.schema.ts:1-24).
OBSERVATION: src/index.ts registers Tracked:Withdrawal and Tracked:Transfer handlers that insert into schema.withdrawal and schema.transfer (source: src/index.ts:1-28).
OBSERVATION: src/api/index.ts mounts the GraphQL middleware at /graphql (source: src/api/index.ts:7).
OBSERVATION: query.json contains a paginated withdrawals query with limit 10 and pageInfo (source: query.json:1).
OBSERVATION: Recorded checks state Ponder generation, codegen, TypeScript typecheck, and GraphQL example query validation passed (source: task recorded checks).
INFERENCE: The delivered source matches the paid manifest's chain id, address, start block, and two event signatures, and contains every named table and handler (source: OBSERVATION lines above).
UNKNOWN: A source-only reading cannot execute Ponder codegen, TypeScript compilation, or a GraphQL query against the generated schema; this verification relied on the recorded checks for those behaviours (source: no executable toolchain or indexed data was available to this review).
NO-FINDINGS: Checked the manifest-required chain id, address, start block, event signatures, tables, handlers, GraphQL route, paginated example query, deployment configuration, and README; all are present and consistent, and the recorded checks say the generated project passed codegen and typechecking.