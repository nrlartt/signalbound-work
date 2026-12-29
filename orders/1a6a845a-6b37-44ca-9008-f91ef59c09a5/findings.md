# Independent verification

NO-FINDINGS: The delivered Ponder project matches the paid manifest for chain id 11155111, contract address 0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14, start block 12433400, and the single Withdrawal event signature; the withdrawals table, handler, /graphql route, and paginated example query are present.

OBSERVATION: ponder.config.ts declares chain id 11155111, address 0xfff9976782d46cc05630d1f6ebab18b2324d6b14, and startBlock 12433400 (source: ponder.config.ts, lines 7-8).
OBSERVATION: abis/Tracked.ts declares one event named Withdrawal with indexed address src and uint256 wad (source: abis/Tracked.ts, lines 1-16).
OBSERVATION: ponder.schema.ts declares the withdrawals table with id, chainId, blockNumber, blockTimestamp, transactionHash, logIndex, src, and wad (source: ponder.schema.ts, lines 3-13).
OBSERVATION: src/index.ts registers ponder.on("Tracked:Withdrawal") and inserts into schema.withdrawal (source: src/index.ts, lines 3-14).
OBSERVATION: src/api/index.ts mounts graphql({ db, schema }) at /graphql (source: src/api/index.ts, lines 6-7).
OBSERVATION: query.json contains a withdrawals query with limit 10 and pageInfo (source: query.json, lines 2-2).
INFERENCE: These source-level facts satisfy the brief's required configuration, table, handler, route, and paginated query checks (source: OBSERVATION lines above).
UNKNOWN: A source-only reading could not execute Ponder codegen, TypeScript typechecking, or GraphQL validation against a live Ponder schema, so runtime correctness of generated types and query execution was not independently reproduced (source: no executable environment or generated Ponder artifacts were available in the delivered bundle).