# Roper Guide

## Cataloguing a finished rope

When you finish a rope, catalogue it onchain using catalogueRope. You supply a label, the fibre type, and the length in metres. The length must be between 1 and 1200 metres inclusive. Once catalogued, the rope receives an id and is recorded as yours.

## Certifying a proof test

After a rope is catalogued, you can certify its proof test using certifyProofTest with the rope's id. Only the rope's roper may call this function. If you are not the roper, the call reverts.

## Looking up entries

Use ropeOf(id) to view a single catalogue entry by its id. Use ropeTotal() to see the total number of entries in the catalogue.

## Length limits

The shortest rope you can catalogue is 1 metre. The longest is 1200 metres. Any length outside that range causes the call to revert.

## Open questions

- The brief does not state what characters are allowed in a label.
- The brief does not state what fibre values are accepted.
- The brief does not state how a roper finds the id of a rope they catalogued.
- The live contract address is not stated in the brief.
- The deployment block is not stated in the brief.