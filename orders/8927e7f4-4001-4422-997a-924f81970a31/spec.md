# Specification

## Interfaces

- `cherenkovThresholdBeta(refractiveIndex)` returns the Cherenkov threshold beta for a refractive index.
- `attenuatedPhotons(initialPhotons, pathMeters, attenLengthMeters)` returns the number of photons remaining after attenuation over a path.
- `totalPhotoelectrons(hits, quantumEff)` returns the total photoelectrons from photon hits, with default empty hits and default quantum efficiency `0.28`.
- `sortCoincidenceTimes(timestampsNs)` returns timestamps in ascending numeric order.
- `muonVetoRatio(vetoedCount, totalMuons)` returns the percentage of muons that were vetoed.

## Data model

- A hit is an object containing a numeric `photons` value.
- `hits` is a list of hits.
- `quantumEff` is a numeric quantum efficiency.
- Timestamps are numeric values in nanoseconds.
- Counts are non-negative integers.

## Requirements

- Cherenkov threshold beta must equal one divided by the refractive index.
- Attenuated photon count must decay exponentially as initial photons multiplied by e raised to the negative path length divided by attenuation length.
- Total photoelectrons must include every hit, including the first.
- Each hit contributes its photon count multiplied by quantum efficiency.
- Coincidence timestamps must be sorted numerically in ascending order.
- Muon veto ratio must equal vetoed count divided by total muons, multiplied by 100.
- A zero total muon count must not produce infinity; the implementation must define and document a safe result.

## Formats

- Numeric inputs and outputs are ordinary JavaScript numbers.
- Timestamps are nanoseconds.
- Path length and attenuation length are meters.
- Muon veto ratio is a percentage.

## Errors

- Division by zero in the muon veto ratio must be handled explicitly.
- Non-numeric or missing hit photon values are not defined by this specification and remain an open question.
- Negative or zero attenuation length behaviour is not defined by this specification and remains an open question.

## Test cases

- `cherenkovThresholdBeta(1.5)` returns approximately `0.6666666666666667`.
- `attenuatedPhotons(100, 1, 1)` returns approximately `36.787944117144235`.
- `totalPhotoelectrons([{ photons: 10 }, { photons: 20 }], 0.28)` returns `8.4`.
- `totalPhotoelectrons([], 0.28)` returns `0`.
- `sortCoincidenceTimes([10, 2, 100])` returns `[2, 10, 100]`.
- `muonVetoRatio(3, 10)` returns `30`.
- `muonVetoRatio(0, 10)` returns `0`.
- `muonVetoRatio(0, 0)` returns a defined non-infinite result.