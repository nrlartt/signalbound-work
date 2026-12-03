import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:Initialize", async ({ event, context }) => {
  await context.db.insert(schema.initialize).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    eventId: event.args.id,
    currency0: event.args.currency0,
    currency1: event.args.currency1,
    fee: BigInt(event.args.fee),
    tickSpacing: BigInt(event.args.tickSpacing),
    hooks: event.args.hooks,
    sqrtPriceX96: event.args.sqrtPriceX96,
    tick: BigInt(event.args.tick),
  });
});
