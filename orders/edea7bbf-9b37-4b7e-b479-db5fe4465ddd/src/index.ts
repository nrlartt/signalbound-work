import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:Transfer", async ({ event, context }) => {
  await context.db.insert(schema.transfer).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    from: event.args.from,
    to: event.args.to,
    tokenId: event.args.tokenId,
  });
});
