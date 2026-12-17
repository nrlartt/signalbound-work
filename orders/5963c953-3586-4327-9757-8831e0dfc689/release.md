# SignalBook Release

## Contract
SignalBook

## Network
Ethereum Sepolia (chain ID 11155111)

## Constructor Arguments
constructorArguments: []

## Deployment Order
1. Deploy SignalBook on Ethereum Sepolia.
2. The deploying wallet becomes the immutable owner.
3. Verify the contract on Etherscan.
4. Confirm paused is false and entryCount is 0.

## What to Check Once Deployed
- owner equals the deploying address.
- paused is false.
- entryCount is 0.
- entryOf(1) returns (address(0), "").
- The contract source matches src/SignalBook.sol.

## What the Contract Is For
A public guestbook for the Cindervale Print Cooperative. Anyone can post short messages while the book is not paused; the owner can remove entries and pause or unpause the book.