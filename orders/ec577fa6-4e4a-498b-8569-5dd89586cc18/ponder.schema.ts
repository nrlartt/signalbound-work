import { onchainTable } from "ponder";

const eventTable0 = onchainTable("initializes", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  eventId: t.hex().notNull(),
  currency0: t.hex().notNull(),
  currency1: t.hex().notNull(),
  fee: t.bigint().notNull(),
  tickSpacing: t.bigint().notNull(),
  hooks: t.hex().notNull(),
  sqrtPriceX96: t.bigint().notNull(),
  tick: t.bigint().notNull(),
}));
export { eventTable0 as initialize };
