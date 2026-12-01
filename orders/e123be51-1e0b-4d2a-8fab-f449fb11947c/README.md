# GateLog

GateLog records which keeper opened which gate, so the cottage knows when each gate was last moved. Nothing of value moves.

## idleTooLong rule

`idleTooLong(gate)` returns `true` when more than `3 × minHoursBetween` has passed since the gate's last opening. If the gate has never been opened, the idle time is measured from registration instead. The warden registers gates with `addGate`, any address may open a gate with `openGate`, and only the warden may close a gate with `closeOut`.