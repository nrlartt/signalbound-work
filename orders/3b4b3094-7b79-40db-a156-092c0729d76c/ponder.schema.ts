import { onchainTable } from "ponder";

const eventTable0 = onchainTable("withdrawals", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  src: t.hex().notNull(),
  wad: t.bigint().notNull(),
}));
export { eventTable0 as withdrawal };

const eventTable1 = onchainTable("transfers", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  src: t.hex().notNull(),
  dst: t.hex().notNull(),
  wad: t.bigint().notNull(),
}));
export { eventTable1 as transfer };
