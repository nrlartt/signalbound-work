# Specification

## Interfaces

The helper exposes three functions: pagesPerSheet(fold), signatures(pageCount, fold), blanks(pageCount, fold) and spineMm(pageCount, paperMicrons). fold is a string naming a fold. pageCount and paperMicrons are numbers. pagesPerSheet returns a whole number of pages per sheet. signatures returns a whole number of signatures. blanks returns a whole number of blank pages. spineMm returns a number of millimetres with one decimal place.

## Data model

The fold table maps folio to 4 pages per sheet, quarto to 8 pages per sheet and octavo to 16 pages per sheet. No other fold names are valid. pageCount must be a whole number of at least 1. paperMicrons must be a whole number from 50 to 300 inclusive.

## Requirements

1. pagesPerSheet accepts folio, quarto or octavo and returns the corresponding pages per sheet.
2. pagesPerSheet rejects any other fold name, including names that differ only in case and names inherited from object prototypes.
3. signatures accepts a valid pageCount and a valid fold and returns the smallest whole number of signatures that can hold the pages.
4. signatures rejects pageCount values that are not whole numbers or are below 1.
5. signatures rejects fold names that are not in the fold table.
6. blanks accepts a valid pageCount and fold and returns the total sheet capacity of the required signatures minus the pageCount.
7. blanks rejects any input that causes signatures to reject.
8. spineMm accepts pageCount and paperMicrons within their valid ranges.
9. spineMm computes leaves as pageCount divided by 2 rounded up to a whole number.
10. spineMm converts leaves times paperMicrons to millimetres, rounds to the nearest whole hundredth of a millimetre, expresses the result to one decimal place, and adds 2 millimetres.
11. spineMm rejects paperMicrons that are not whole numbers or are outside 50 to 300 inclusive.
12. spineMm rejects pageCount values that are not whole numbers or are below 1.
13. In spineMm, paper validation occurs before page validation.

## Formats

Input fold is a case-sensitive string. Input pageCount is an integer. Input paperMicrons is an integer. Output from pagesPerSheet, signatures and blanks is an integer. Output from spineMm is a decimal number representing millimetres, with the board allowance included.

## Errors

pagesPerSheet, signatures and blanks report an unknown fold error. signatures and blanks report a bad pages error for invalid pageCount. spineMm reports a bad paper error for invalid paperMicrons and a bad pages error for invalid pageCount, checking paper first.

## Test cases

pagesPerSheet folio returns 4.
pagesPerSheet octavo returns 16.
pagesPerSheet Octavo rejects.
pagesPerSheet toString rejects.
pagesPerSheet quarto returns 8.
signatures 16 octavo returns 1.
signatures 17 octavo returns 2.
signatures 1 folio returns 1.
signatures 0 folio rejects.
signatures 1.5 folio rejects.
signatures 10 sexto rejects.
blanks 17 octavo returns 15.
blanks 16 octavo returns 0.
blanks 10 quarto returns 6.
blanks 0 folio rejects.
spineMm 200 pages 100 microns returns 12.
spineMm 201 pages 100 microns returns 12.1.
spineMm 1 page 50 microns returns 2.1.
spineMm 96 pages 120 microns returns 7.8.
spineMm 10 pages 49 microns rejects.
spineMm 10 pages 301 microns rejects.
spineMm 0 pages 100 microns rejects.