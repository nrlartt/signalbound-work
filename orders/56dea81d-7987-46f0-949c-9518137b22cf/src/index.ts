import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:NewResolver", async ({ event, context }) => {
  await context.db.insert(schema.newResolver).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    node: event.args.node,
    resolver: event.args.resolver,
  });
});

ponder.on("Tracked:NewOwner", async ({ event, context }) => {
  await context.db.insert(schema.newOwner).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    node: event.args.node,
    label: event.args.label,
    owner: event.args.owner,
  });
});
