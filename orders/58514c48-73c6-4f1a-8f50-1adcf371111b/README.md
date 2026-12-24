# HydrothermalVentLog

## Overview

HydrothermalVentLog is the Kuroshio Trench Buoy Network's onchain deep-sea vent registry. Shipboard surveyors log newly surveyed vents, discoverers confirm sites after sample verification, and anyone can query vent records.

## Core functions

- logVent(siteName, mineralClass, depthMeters, tempTenthsC) — logs a new vent for shipboard surveyors
- confirmVent(id) — confirms a site after sample verification, callable by the discoverer
- getVent(id) — read view returning a vent record
- ventTotal() — read view returning the total count of logged vents

## Documentation

- docs/oceanographer-guide.md — walkthrough for shipboard scientists
- docs/developer-reference.md — ABI signatures, events, revert conditions, and Sepolia integration notes

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.