# Specification

## Interfaces

- Provide a function named tallyVisitors that accepts one input representing a collection of visitor entries.
- Each entry provides a gate name and a visitor count.
- The function returns a result object containing totals, gates, and busiest.

## Data model

- totals is a plain object mapping each distinct gate name to the summed visitor count for that gate across all provided entries.
- gates is a new array containing each distinct gate name exactly once, sorted alphabetically.
- busiest is the gate name with the largest total visitor count, or null when there are no entries.
- When multiple gates share the largest total, busiest is the alphabetically first gate among those tied gates.

## Requirements

- Sum visitor counts per gate across all provided entries.
- Accept entries where gate is a non-empty string and visitors is a non-negative integer.
- Return a new totals object and a new gates array on every call.
- Do not mutate the input collection or any entry object.
- Select busiest by highest total, breaking ties alphabetically.
- Return null for busiest when no entries are provided.
- Throw an error when an entry is invalid.
- The project must include a README with a Limitations section stating which inputs are unsupported.

## Formats

- Input: an array of objects, each with a string gate field and a non-negative integer visitors field.
- Output: a plain object with totals (object), gates (array of strings), and busiest (string or null).

## Errors

- Invalid entries must cause an error to be thrown.
- The exact error type and message are not specified by the supplied material and remain an open question for implementation.

## Test cases

- No entries returns an empty totals object, an empty gates array, and busiest as null.
- A single valid entry returns that gate's count as its total, that gate as the only gate, and that gate as busiest.
- Multiple entries for the same gate return the summed total for that gate.
- Multiple different gates return totals for each gate and gates sorted alphabetically.
- When two gates have the same highest total, busiest is the alphabetically first of those gates.
- The input array and its entry objects remain unchanged after the call.
- An invalid entry causes the function to throw an error, including cases such as an empty gate name, a negative visitor count, or a non-integer visitor count.
- The public interface exposes the required function name tallyVisitors.
