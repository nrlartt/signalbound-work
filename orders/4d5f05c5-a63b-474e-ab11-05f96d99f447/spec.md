# Specification

## Interfaces

The public interface is a single synchronous helper that accepts two integer inputs: an expected output amount and a slippage value in basis points. It returns a result object. It throws an error for invalid inputs.

## Data model

- expectedOut: a non-negative integer input amount.
- slippageBps: an integer slippage value in basis points, constrained to the range 0 through 5000 inclusive.
- deduction: a non-negative integer derived from the inputs.
- minOut: a non-negative integer derived as expectedOut minus deduction.
- Result object: contains expectedOut, slippageBps, deduction, and minOut.

## Requirements

- The helper must reject expectedOut values that are not integers or are negative.
- The helper must reject slippageBps values that are not integers, are negative, or exceed 5000.
- For valid inputs, deduction must equal the floor of expectedOut multiplied by slippageBps, divided by 10000.
- For valid inputs, minOut must equal expectedOut minus deduction.
- The returned object must include the original expectedOut and slippageBps alongside deduction and minOut.
- The helper must be deterministic for identical valid inputs.

## Formats

Inputs are JavaScript integers. The result is a plain object with four integer-valued properties. Errors are standard Error instances with the specified messages.

## Errors

- Invalid expectedOut: throw an Error with message 'invalid expectedOut'.
- Invalid slippageBps: throw an Error with message 'invalid slippageBps'.

## Test cases

- Valid zero slippage returns deduction 0 and minOut equal to expectedOut.
- Valid maximum slippage of 5000 basis points returns deduction equal to half of expectedOut using integer floor rounding.
- A case requiring floor rounding, such as expectedOut 1 and slippageBps 1, returns deduction 0.
- A case with a non-zero fractional deduction, such as expectedOut 3 and slippageBps 3333, returns the floored deduction.
- Negative expectedOut is rejected.
- Non-integer expectedOut is rejected.
- Negative slippageBps is rejected.
- slippageBps greater than 5000 is rejected.
- Non-integer slippageBps is rejected.
