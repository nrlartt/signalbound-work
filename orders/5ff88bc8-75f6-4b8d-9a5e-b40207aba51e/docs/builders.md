# Builder Guide

This guide walks a masterBuilder through checking a hull before launching.

## Look up a hull id

Call hullOf(id) with the hull identifier. The view returns the hull's name, timber, length in centimetres, and seaworthy flag. If no hull exists for that id, the contract reverts with NoSuchHull.

## Check the seaworthy flag

Inspect the seaworthy field returned by hullOf(id). A hull may only launch when this flag is true. If it is false, call markSeaworthy(id, true) only after the annual check has been completed and recorded.

## Verify timber and length specs

Compare the timber string returned by hullOf(id) against the vessel's build specification. Confirm that lengthCm is between 200 and 1500 centimetres inclusive, as required by recordHull.

## Confirm builder authorisation

Only masterBuilder may call recordHull and markSeaworthy. Verify that the calling address holds the masterBuilder role before attempting either function.

## Record the pre-launch check

Note the hull id, name, timber, length, and seaworthy status in the launch log. Proceed to launch only when every check passes.

## Launch

Once the hull exists, is seaworthy, and matches its timber and length specification, the vessel may launch.