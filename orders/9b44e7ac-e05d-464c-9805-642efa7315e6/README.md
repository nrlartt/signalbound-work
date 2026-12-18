# KilnQueue

KilnQueue is a firing-slot booking register for the Copperkiln Ceramic Guild. Studio members reserve shelf space for upcoming kiln cycles.

The kilnMaster opens a cycle with a cone temperature (4, 6, or 10) and a shelf capacity of 1 to 200. Any address may reserve 1 to 10 shelves on an open cycle while space remains, but a potter may hold only one reservation per cycle.

Sealing a cycle locks it: once the kilnMaster seals a cycle, no further bookings or cancellations are allowed for that cycle. The cycle remains sealed for the rest of its life.

Missing cycle ids revert with NoSuchCycle, and only the kilnMaster may open or seal cycles.