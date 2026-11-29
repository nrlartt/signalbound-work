# EIP-2718 Typed Transaction Envelope: Sourced Report

## Observations

OBSERVATION: Source 1 is titled "EIP-2718: Typed Transaction Envelope", is Standards Track Core, Final, authored by Micah Zoltu (@MicahZoltu), and Created 2020-06-13. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: Source 2 is titled "EIPs/EIPS/eip-2718.md at master · ethereum/EIPs · GitHub", lists author Micah Zoltu (@MicahZoltu), status Final, type Standards Track, category Core, created 2020-06-13, and description "Defines a new transaction type that is an envelope for future transaction types." (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: The abstract states that TransactionType || TransactionPayload is a valid transaction and TransactionType || ReceiptPayload is a valid transaction receipt, where TransactionType identifies the format and *Payload is the transaction/receipt contents defined in future EIPs. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same abstract statement appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: TransactionType is defined as a positive unsigned 8-bit number between 0 and 0x7f that represents the type of the transaction. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same TransactionType range definition appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: The rationale states that 0x7f is plenty for the foreseeable future, leaves open options for extending the range such as using the high bit as a continuation bit, and prevents colliding with legacy transaction types, which always start with a byte >= 0xc0. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same rationale text appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: A transaction is either TransactionType || TransactionPayload or LegacyTransaction, where LegacyTransaction is rlp([nonce, gasPrice, gasLimit, to, value, data, v, r, s]). (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same transaction alternatives and LegacyTransaction definition appear in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: A receipt is either TransactionType || ReceiptPayload or LegacyReceipt, where LegacyReceipt is rlp([status, cumulativeGasUsed, logsBloom, logs]). (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same receipt alternatives and LegacyReceipt definition appear in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: All signatures for future transaction types SHOULD include the TransactionType as the first byte of the signed data, to avoid signature reuse across transaction types. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same signature recommendation appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: The TransactionType of the receipt MUST match the TransactionType of the transaction with a matching Index. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same receipt/transaction matching rule appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

OBSERVATION: The specification defines || as the byte/byte-array concatenation operator. (source: https://eips.ethereum.org/EIPS/eip-2718)

OBSERVATION: The same concatenation definition appears in source 2. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

## Inferences

INFERENCE: A legacy transaction is distinguished from a typed transaction because a typed transaction begins with a TransactionType byte between 0 and 0x7f, while legacy transactions always start with a byte >= 0xc0, so the first byte alone differentiates the two formats. (source: https://eips.ethereum.org/EIPS/eip-2718)

INFERENCE: The same distinction holds from source 2 because it contains the identical TransactionType range and legacy-starting-byte rationale. (source: https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md)

## Unread sources and limitations

UNKNOWN: No unread sources exist; both requested pages were successfully fetched. (source: worker fetch result for source 1 and source 2)

## Sources

https://eips.ethereum.org/EIPS/eip-2718
https://github.com/ethereum/EIPs/blob/master/EIPS/eip-2718.md