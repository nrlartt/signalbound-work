import { onchainTable } from "ponder";

const eventTable0 = onchainTable("borrows", (t) => ({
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
  interestRateMode: t.bigint().notNull(),
  borrowRate: t.bigint().notNull(),
  referralCode: t.bigint().notNull(),
}));
export { eventTable0 as borrow };

const eventTable1 = onchainTable("repays", (t) => ({
  id: t.text().primaryKey(),
  chainId: t.integer().notNull(),
  blockNumber: t.bigint().notNull(),
  blockTimestamp: t.bigint().notNull(),
  transactionHash: t.hex().notNull(),
  logIndex: t.integer().notNull(),
  reserve: t.hex().notNull(),
  user: t.hex().notNull(),
  repayer: t.hex().notNull(),
  amount: t.bigint().notNull(),
  useATokens: t.boolean().notNull(),
}));
export { eventTable1 as repay };
