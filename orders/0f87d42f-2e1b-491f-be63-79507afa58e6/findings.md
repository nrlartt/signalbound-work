# Independent verification

NO-FINDINGS: checked the delivered Ponder configuration, ABI, schema, handlers, GraphQL route, paginated example query, deployment configuration, and README against the paid brief; chain id 11155111, target address 0xfff9976782d46cc05630d1f6ebab18b2324d6b14, start block 12442000, both Deposit and Withdrawal event signatures, both named tables and handlers, the /graphql route, and the paginated deposits query are present and consistent with the recorded checks.

OBSERVATION: ponder.config.ts declares chain id 11155111, address 0xfff9976782d46cc05630d1f6ebab18b2324d6b14, and startBlock 12442000 (source: ponder.config.ts, lines 7-9).
OBSERVATION: abis/Tracked.ts declares the two required event signatures with the required indexed and non-indexed parameters (source: abis/Tracked.ts, lines 1-24).
OBSERVATION: ponder.schema.ts defines the deposits and withdrawals tables with the expected event fields (source: ponder.schema.ts, lines 1-24).
OBSERVATION: src/index.ts registers handlers for Tracked:Deposit and Tracked:Withdrawal (source: src/index.ts, lines 3-24).
OBSERVATION: src/api/index.ts mounts graphql at /graphql (source: src/api/index.ts, lines 6-7).
OBSERVATION: query.json contains a paginated deposits query with limit 10 and pageInfo (source: query.json, lines 1-1).
UNKNOWN: whether pinned Ponder codegen and tsc --noEmit actually pass in this environment could not be established because no commands were executed during this source-only verification (source: review scope, no command execution performed).