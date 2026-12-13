# SondeLog launch checklist

Numbered steps from filling the balloon to recording burst. Each step names the contract call made at that point (launch, burst or lost) and what to check before sending it.

## Steps

1. Fill the balloon with lifting gas. Before sending the launch call, check that the balloon envelope is intact and the gas volume matches the flight plan.
2. Attach the SondeLog payload to the balloon. Before sending the launch call, check that the payload is secured and the serial number is recorded.
3. Power on the payload and confirm telemetry is received. Before sending the launch call, check that the ground station is decoding the downlink.
4. Move to the launch site and confirm weather is within limits. Before sending the launch call, check wind speed and direction against the launch criteria.
5. Make the launch contract call. Check that the caller is registered as a launcher and that the balloon serial has not been used before.
6. Track the balloon as it ascends. Check that altitude readings are increasing and within the expected range.
7. Monitor for burst conditions. Check that the burst detection logic is armed and reporting.
8. Make the burst contract call when the balloon bursts. Check that the burst altitude has been observed and the flight is airborne.
9. Track the payload descent after burst. Check that the descent rate and landing zone are being reported.
10. Confirm payload landing and recovery status. Check that the flight is no longer airborne before closing it out.
11. Make the lost contract call if the flight cannot be tracked or recovered. Check that the flight was airborne and that recovery efforts have been exhausted.
12. Record burst details in the flight log. Check that burst altitude, time and location are captured.

## Open questions

The brief does not state who is authorized to make the lost call beyond the role table in docs/roles.md, nor does it define what counts as exhausted recovery efforts.