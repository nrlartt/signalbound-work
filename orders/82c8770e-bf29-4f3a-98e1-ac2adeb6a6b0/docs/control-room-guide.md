# Control Room Guide

This guide is a plain-language operational reference for solar-tower dispatchers using ReceiverFluxRegistry at the Ouarzazate Heliostat Solar Tower. The contract monitors 16 absorber panels and uses kW/m2 flux thresholds with automatic defocus alerts.

## Peak Flux Limits

Peak flux limits are defined by kW/m2 flux thresholds. The brief does not state the numeric threshold values, per-panel limits, or how limits are configured in operation. Dispatchers should treat the configured contract limits as authoritative and record any discrepancy as an open question for engineering review.

## Emergency Mirror Defocus Procedures

Automatic defocus alerts are part of the contract's monitoring behavior. The brief does not specify the alert trigger sequence, mirror groups affected, manual override steps, or confirmation requirements. Dispatchers must follow site emergency procedures and escalate unresolved alert behavior rather than assuming a documented sequence.

## Cloud-Transient Handling

The brief does not describe cloud-transient handling rules, such as transient detection windows, hold times, or whether transient readings affect defocus alerts. This is an open question and should not be inferred from general practice.

## Shift Sign-Off

The brief does not define shift sign-off fields, required records, or approval workflow. Dispatchers should record observed panel status, alert activity, and any unresolved items, then escalate missing requirements as open questions.

## Open Questions

- What are the numeric kW/m2 flux thresholds and are they per panel or global?
- What exact sequence follows an automatic defocus alert?
- How are cloud transients detected and handled?
- What records are required for shift sign-off?
