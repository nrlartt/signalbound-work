import { onchainTable } from "ponder";

const eventTable0 = onchainTable("newResolvers", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  node: t.hex().notNull(),
  resolver: t.hex().notNull(),
}));
export { eventTable0 as newResolver };

const eventTable1 = onchainTable("newOwners", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  node: t.hex().notNull(),
  label: t.hex().notNull(),
  owner: t.hex().notNull(),
}));
export { eventTable1 as newOwner };
