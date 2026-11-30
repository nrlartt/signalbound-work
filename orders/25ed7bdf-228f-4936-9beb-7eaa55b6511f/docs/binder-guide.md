# Binder guide

## What this guide is for

This guide explains, in non-technical terms, how ThreadLot represents colour and ply. It is written for a binder who is not expected to read Solidity code.

## Colour

ThreadLot stores a colour as bytes6, which means exactly six bytes. A common web colour such as #7A2E2E is written with a hash and six hexadecimal characters. To encode it as bytes6, remove the hash and treat the remaining six characters as three pairs, each pair becoming one byte:

- 7A becomes the first byte
- 2E becomes the second byte
- 2E becomes the third byte

That gives three bytes. Because bytes6 requires six bytes, the remaining three bytes are zero, so the full encoding is 7A 2E 2E 00 00 00.

## Ply

Ply is a whole number from 2 to 12. It describes a property of the lot chosen at registration. The brief does not state what ply physically means for a thread or yarn, so a binder should treat it as a code recorded with the lot, not as a measurement they can take with a ruler.

## Registering a lot

To register a lot, a caller supplies the colour as bytes6, a length in metres between 1 and 2000, and a ply between 2 and 12. The contract returns a lot number starting at 1.

## Retiring a lot

Only the person who registered a lot may retire it, and only once.

## Open questions

- The brief does not state what ply means in physical terms for a binder.
- The brief does not state whether the colour #7A2E2E has any special meaning in ThreadLot beyond being an example.
- The brief does not state who may register a lot or whether there is a cost to do so, because nothing in the contract is payable and there is no owner.