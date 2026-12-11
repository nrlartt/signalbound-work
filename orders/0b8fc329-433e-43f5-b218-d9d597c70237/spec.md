# Specification

## Interfaces

The helper exposes five functions. Each takes the arguments listed below and returns a value or throws an error with the stated message.

- frontHorse(seconds, rpm): seconds is an integer from 0 to 3600 inclusive; rpm is an integer from 2 to 8 inclusive. Returns an integer from 1 to 24 inclusive.
- rideFare(age, rides): age is an integer from 0 to 120 inclusive; rides is an integer from 1 to 10 inclusive. Returns an integer amount.
- organTune(index): index is any integer. Returns one of four named tunes.
- ringOdds(ringsLeft, riders): ringsLeft is an integer from 0 to 10 inclusive; riders is an integer from 1 to 48 inclusive. Returns a number.
- horseTag(row, n): row is one of the strings outer, middle, inner; n is an integer from 1 to 8 inclusive. Returns a string tag.

## Data model

The helper uses fixed internal constants: twenty-four horses, four tunes in a fixed order, and three rows identified by outer, middle and inner. No external state or configuration is exposed.

## Requirements

1. frontHorse must return the horse number at the front after the given seconds at the given rpm, wrapping around the twenty-four horses.
2. rideFare must charge the per-ride rate for the age band, counting every fifth ride as free.
3. organTune must return the tune at the wrapped position of the index in the four-tune cycle.
4. ringOdds must return the rounded odds value capped at one hundred.
5. horseTag must return the carousel tag for the given row and horse number.
6. frontHorse must throw when seconds is not an integer in 0..3600 or rpm is not an integer in 2..8.
7. rideFare must throw when age is not an integer in 0..120 or rides is not an integer in 1..10.
8. organTune must throw when index is not an integer.
9. ringOdds must throw when ringsLeft is not an integer in 0..10 or riders is not an integer in 1..48.
10. horseTag must throw when row is not one of the three row names or n is not an integer in 1..8.

## Formats

frontHorse returns an integer. rideFare returns an integer. organTune returns a string tune name. ringOdds returns a number with one decimal place. horseTag returns a string of the form LC-<row letter><number>.

## Errors

frontHorse throws "seconds?" or "rpm?". rideFare throws "age?" or "rides?". organTune throws "index?". ringOdds throws "rings?" or "riders?". horseTag throws "row?" or "n?".

## Test cases

frontHorse(0,4) returns 1; frontHorse(1,4) returns 2; frontHorse(14,4) returns 23; frontHorse(15,4) returns 24; frontHorse(16,4) returns 1; frontHorse(7,5) returns 15; frontHorse(3600,8) returns 24; frontHorse(3601,4) throws "seconds?"; frontHorse(10,1) throws "rpm?"; frontHorse(10,9) throws "rpm?"; frontHorse(2.5,4) throws "seconds?".
rideFare(12,1) returns 150; rideFare(13,1) returns 250; rideFare(12,4) returns 600; rideFare(12,5) returns 600; rideFare(30,9) returns 1800; rideFare(30,10) returns 2000; rideFare(30,0) throws "rides?"; rideFare(30,11) throws "rides?"; rideFare(121,1) throws "age?"; rideFare(30,"3") throws "rides?".
organTune(0) returns "Waltz"; organTune(3) returns "March"; organTune(4) returns "Waltz"; organTune(-1) returns "March"; organTune(-5) returns "March"; organTune(1.5) throws "index?"; organTune("2") throws "index?".
ringOdds(0,10) returns 0; ringOdds(1,3) returns 333.3; ringOdds(2,3) returns 666.7; ringOdds(1,8) returns 125; ringOdds(1,16) returns 62.5; ringOdds(10,5) returns 200; ringOdds(10,48) returns 20.8; ringOdds(11,5) throws "rings?"; ringOdds(1,0) throws "riders?"; ringOdds(1,49) throws "riders?".
horseTag("outer",3) returns "LC-O3"; horseTag("inner",8) returns "LC-I8"; horseTag("middle",1) returns "LC-M1"; horseTag("middle",0) throws "n?"; horseTag("middle",9) throws "n?"; horseTag("Outer",3) throws "row?"; horseTag("hasOwnProperty",3) throws "row?"; horseTag("centre",3) throws "row?".
Open question: whether any additional functions exist beyond the five specified.
Open question: whether internal constants can change at runtime.
Open question: whether error messages remain stable across versions.
Open question: whether the helper is imported as a module or run standalone.
Open question: whether there are performance or concurrency constraints.
Open question: whether any state persists between calls.
Open question: whether the functions are exposed over a network interface.