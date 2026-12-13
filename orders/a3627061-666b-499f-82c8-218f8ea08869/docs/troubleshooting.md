# SondeLog troubleshooting

Error cases taken from the contract's errors. Each case lists Cause and Fix.

## NotLauncher
Cause: The caller is not registered as a launcher.
Fix: Have the contract administrator grant the launcher role to the caller, or use an account that already holds it.

## BadBalloon
Cause: The balloon does not meet the contract's requirements for a launch.
Fix: Verify the balloon envelope, gas volume and serial number against the flight plan before retrying.

## SerialUsed
Cause: The balloon serial number has already been used in a previous flight.
Fix: Use a balloon with a new, unused serial number.

## NotAirborne
Cause: The flight is not currently airborne.
Fix: Confirm the flight status; only airborne flights can accept burst or lost calls.

## BadAltitude
Cause: The reported altitude is outside the accepted range.
Fix: Check the telemetry reading and correct the altitude value before resubmitting.

## NotForecaster
Cause: The caller is not registered as a forecaster.
Fix: Have the contract administrator grant the forecaster role to the caller, or use an account that already holds it.

## Open questions

None identified from the brief.