import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:Borrow", async ({ event, context }) => {
  await context.db.insert(schema.borrow).values({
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
    interestRateMode: BigInt(event.args.interestRateMode),
    borrowRate: event.args.borrowRate,
    referralCode: BigInt(event.args.referralCode),
  });
});

ponder.on("Tracked:Repay", async ({ event, context }) => {
  await context.db.insert(schema.repay).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    reserve: event.args.reserve,
    user: event.args.user,
    repayer: event.args.repayer,
    amount: event.args.amount,
    useATokens: event.args.useATokens,
  });
});
