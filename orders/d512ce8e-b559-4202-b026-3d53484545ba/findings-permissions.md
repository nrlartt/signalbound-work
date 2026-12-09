# findings-permissions.md

# findings-permissions.md

## summary

I read the TourPayroll source for every access control, every role, and every path that skips one, and recorded each permission-relevant observation with its file and line, why it matters, and what could not be checked from this angle. This step did not produce the merged and ranked audit.md report.

## findings

OBSERVATION: The constructor sets producer to msg.sender, establishing a single producer role with no other roles defined. (source: TourPayroll.sol, constructor lines 22-24)

OBSERVATION: create requires msg.sender == producer, so only the producer can create streams, and it is payable so the producer funds the deposit with msg.value. (source: TourPayroll.sol, create lines 31-32)

OBSERVATION: create performs no zero-address check on the recipient parameter before storing it in the Stream struct. (source: TourPayroll.sol, create line 36)

INFERENCE: A stream created with recipient address(0) would direct earned ETH to an address nobody can control, and withdraw's require(msg.sender == s.recipient) would block any real recipient from claiming it. (source: TourPayroll.sol, create line 36 and withdraw line 52)

OBSERVATION: earned is a public view function with no access control; anyone can read any stream's earned amount. (source: TourPayroll.sol, earned lines 40-47)

OBSERVATION: withdraw requires msg.sender == s.recipient, so only the current recipient can withdraw earned ETH for a stream. (source: TourPayroll.sol, withdraw lines 51-52)

OBSERVATION: withdraw pays the recipient via s.recipient.call{value: amount} before updating s.withdrawn, creating a reentrancy window where the recipient can re-enter withdraw with the same withdrawn value. (source: TourPayroll.sol, withdraw lines 55-58)

OBSERVATION: cancel requires msg.sender == producer || msg.sender == s.recipient, so either party may cancel a stream. (source: TourPayroll.sol, cancel line 64)

OBSERVATION: cancel does not check s.cancelled before proceeding, so a stream can be cancelled a second time after the first cancellation. (source: TourPayroll.sol, cancel lines 64-71)

INFERENCE: A second cancel recomputes owed and refund from the same deposit and earned values, potentially paying out again for a stream whose funds were already split. (source: TourPayroll.sol, cancel lines 64-71)

OBSERVATION: changeRecipient requires msg.sender == s.recipient || msg.sender == producer, so either the current recipient or the producer may change the recipient. (source: TourPayroll.sol, changeRecipient line 76)

INFERENCE: The producer can redirect earned-but-unpaid ETH to a new recipient by calling changeRecipient, because earned is computed live at withdraw time and is not tied to the original recipient. (source: TourPayroll.sol, changeRecipient lines 76-78 and earned lines 40-47)

OBSERVATION: setProducer requires tx.origin == producer rather than msg.sender == producer, so it can only be called directly by the producer EOA and not through a contract. (source: TourPayroll.sol, setProducer line 84)

INFERENCE: Using tx.origin for producer authorization blocks contract-based producer governance and is a weaker, unusual access-control pattern compared to msg.sender. (source: TourPayroll.sol, setProducer line 84)

OBSERVATION: streamCount is a public view function with no access control; anyone can read the number of streams. (source: TourPayroll.sol, streamCount lines 90-92)

OBSERVATION: No function renounces or transfers the producer role except setProducer, and no function pauses or freezes the contract. (source: TourPayroll.sol, all functions)

UNKNOWN: Whether the contract holds any ETH balance at deployment or whether the producer has funded any streams could not be established from the source alone. (source: TourPayroll.sol, constructor and create; no deployment or balance data supplied)

UNKNOWN: Whether any stream has been created, cancelled, or had its recipient changed could not be established from the source alone. (source: TourPayroll.sol, all state-changing functions; no transaction history supplied)

UNKNOWN: Whether the producer is an EOA or a contract at deployment could not be established, which affects whether setProducer's tx.origin check can ever be satisfied after the constructor. (source: TourPayroll.sol, constructor line 23 and setProducer line 84; no deployment context supplied)
