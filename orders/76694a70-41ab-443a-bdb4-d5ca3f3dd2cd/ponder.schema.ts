import { onchainTable } from "ponder";

const eventTable0 = onchainTable("answerUpdateds", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  current: t.bigint().notNull(),
  roundId: t.bigint().notNull(),
  updatedAt: t.bigint().notNull(),
}));
export { eventTable0 as answerUpdated };

const eventTable1 = onchainTable("newRounds", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  roundId: t.bigint().notNull(),
  startedBy: t.hex().notNull(),
  startedAt: t.bigint().notNull(),
}));
export { eventTable1 as newRound };
