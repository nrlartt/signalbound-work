import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:PoolCreated", async ({ event, context }) => {
  await context.db.insert(schema.poolCreated).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    token0: event.args.token0,
    token1: event.args.token1,
    fee: BigInt(event.args.fee),
    tickSpacing: BigInt(event.args.tickSpacing),
    pool: event.args.pool,
  });
});
