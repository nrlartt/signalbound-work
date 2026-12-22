# BenchLocker

BenchLocker is a numbered watchmaker-tray locker contract for Mossford Clockworks. Horologists check out calibration trays and return them after servicing movements.

Each locker has a maximum weight in grams; a checkout is rejected when the movement weight is zero or exceeds the locker's maxWeightGrams, enforcing the weight limit at every claim.