# Specification

## Interfaces
feedGrams takes a fish count and a size in centimetres and returns a gram amount.
tankLitres takes length, width and height in centimetres and returns a litre amount.
ticket takes an age and a membership flag and returns a price in minor currency units.
feedingAt takes a minute of day and returns the feeding name active at that minute or none.
tankCode takes a zone name and a tank number and returns a zone code string.

## Data model
Zones are reef, kelp, river and deep, mapped to two-letter codes.
Feedings occur at fixed start times, each lasting twenty minutes.
Ages range from zero to one hundred twenty inclusive.
Tank dimensions range from ten to four hundred centimetres inclusive.
Fish counts range from one to five hundred inclusive.
Sizes range from one to sixty centimetres inclusive.
Tank numbers range from one to ninety-nine inclusive.
Minutes range from five hundred forty to one thousand eighty inclusive.

## Requirements
feedGrams rejects counts outside one to five hundred and sizes outside one to sixty.
feedGrams computes count times size times three divided by ten, rounds up to the nearest tenth, then divides by ten.
tankLitres rejects any dimension outside ten to four hundred or any non-integer dimension.
tankLitres computes length times width times height times nine divided by ten thousand, rounded down.
ticket rejects ages outside zero to one hundred twenty and non-boolean membership values.
ticket charges zero under age four, six hundred fifty from age four to fifteen, seven hundred from age sixty-five onward, and one thousand one hundred otherwise.
ticket halves the price and rounds down for members.
feedingAt rejects minutes outside five hundred forty to one thousand eighty.
feedingAt returns the feeding whose twenty-minute window contains the minute, otherwise none.
tankCode rejects zone names not in the zone set and tank numbers outside one to ninety-nine.
tankCode returns the zone code, a hyphen, and the tank number padded to two digits.

## Formats
feedGrams input: integer count, integer size in centimetres; output: decimal grams.
tankLitres input: three integers in centimetres; output: integer litres.
ticket input: integer age, boolean member; output: integer price.
feedingAt input: integer minute; output: feeding name string or the literal none.
tankCode input: string zone, integer tank number; output: code-hyphen-two-digit-number.

## Errors
feedGrams throws count? for invalid count and size? for invalid size.
tankLitres throws cm? for any invalid dimension.
ticket throws age? for invalid age and member? for non-boolean member.
feedingAt throws minute? for invalid minute.
tankCode throws zone? for unknown zone and n? for invalid tank number.

## Test cases
feedGrams(1,1) equals 0.1.
feedGrams(10,4) equals 1.2.
feedGrams(7,3) equals 0.7.
feedGrams(500,60) equals 900.
feedGrams(3,7) equals 0.7.
feedGrams(0,5) throws count?.
feedGrams(5,61) throws size?.
feedGrams(2.5,5) throws count?.
tankLitres(100,50,40) equals 180.
tankLitres(10,10,10) equals 0.
tankLitres(33,21,17) equals 11.
tankLitres(400,400,400) equals 5760.
tankLitres(9,50,50) throws cm?.
tankLitres(100,50,"40") throws cm?.
ticket(3,false) equals 0.
ticket(4,false) equals 650.
ticket(15,false) equals 650.
ticket(16,false) equals 1100.
ticket(64,true) equals 550.
ticket(65,false) equals 700.
ticket(15,true) equals 325.
ticket(121,false) throws age?.
ticket(30,"yes") throws member?.
ticket(30,1) throws member?.
feedingAt(540) equals Sharks.
feedingAt(600) equals Sharks.
feedingAt(619) equals Sharks.
feedingAt(620) equals none.
feedingAt(735) equals Rays.
feedingAt(900) equals Otters.
feedingAt(1080) equals none.
feedingAt(539) throws minute?.
feedingAt(600.5) throws minute?.
tankCode("reef",3) equals RF-03.
tankCode("deep",99) equals DP-99.
tankCode("kelp",10) equals KP-10.
tankCode("Reef",3) throws zone?.
tankCode("constructor",3) throws zone?.
tankCode("river",0) throws n?.
tankCode("river",100) throws n?.