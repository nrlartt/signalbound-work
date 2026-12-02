import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:Supply", async ({ event, context }) => {
  await context.db.insert(schema.supply).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    reserve: event.args.reserve,
    user: event.args.user,
    onBehalfOf: event.args.onBehalfOf,
    amount: event.args.amount,
    referralCode: BigInt(event.args.referralCode),
  });
});
