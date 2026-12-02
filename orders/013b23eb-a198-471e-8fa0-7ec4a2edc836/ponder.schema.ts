import { onchainTable } from "ponder";

const eventTable0 = onchainTable("supplies", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  reserve: t.hex().notNull(),
  user: t.hex().notNull(),
  onBehalfOf: t.hex().notNull(),
  amount: t.bigint().notNull(),
  referralCode: t.bigint().notNull(),
}));
export { eventTable0 as supply };
