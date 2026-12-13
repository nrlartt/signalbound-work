# SondeLog roles

## Role permissions

| Role | Can call | Cannot call | Granted by |
|------|----------|-------------|------------|
| forecaster | launch | burst, lost | contract administrator |
| launcher | launch, burst, lost | none | contract administrator |
| visitor | none | launch, burst, lost | contract administrator |

## Removing a launcher with an airborne flight

If a launcher has an airborne flight, removing that launcher must account for the in-flight SondeLog payload. The brief does not state whether the airborne flight must be completed, transferred to another launcher, or closed with a lost call before removal can proceed.

The brief also does not state who may initiate the removal of a launcher, what on-chain call performs the removal, or whether removal is immediate or delayed while a flight is airborne.