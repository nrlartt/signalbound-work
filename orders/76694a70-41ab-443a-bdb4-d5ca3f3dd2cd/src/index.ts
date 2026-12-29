import { ponder } from "ponder:registry";
import schema from "ponder:schema";

ponder.on("Tracked:AnswerUpdated", async ({ event, context }) => {
  await context.db.insert(schema.answerUpdated).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    current: event.args.current,
    roundId: event.args.roundId,
    updatedAt: event.args.updatedAt,
  });
});

ponder.on("Tracked:NewRound", async ({ event, context }) => {
  await context.db.insert(schema.newRound).values({
    id: event.id,
    chainId: context.chain.id,
    blockNumber: event.block.number,
    blockTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    roundId: event.args.roundId,
    startedBy: event.args.startedBy,
    startedAt: event.args.startedAt,
  });
});
