import { onchainTable } from "ponder";

const eventTable0 = onchainTable("poolCreateds", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  token0: t.hex().notNull(),
  token1: t.hex().notNull(),
  fee: t.bigint().notNull(),
  tickSpacing: t.bigint().notNull(),
  pool: t.hex().notNull(),
}));
export { eventTable0 as poolCreated };
