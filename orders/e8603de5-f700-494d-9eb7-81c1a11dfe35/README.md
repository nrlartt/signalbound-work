# CaskRegister

CaskRegister tracks oak casks of cider from filling to bottling. It enforces minimum ageing periods based on cider variety and records bottled litres per variety.

## Ageing Periods

Each variety must age for a minimum period before bottling:

- **Bittersweet** (variety 0): 120 days
- **Sharp** (variety 1): 90 days
- **Sweet** (variety 2): 60 days

## Dated Examples

- A bittersweet cask filled on **January 1st** is ready to bottle on **May 1st** (120 days later).
- A sharp cask filled on **January 1st** is ready to bottle on **April 1st** (90 days later).
- A sweet cask filled on **January 1st** is ready to bottle on **March 2nd** (60 days later).

## Features

- Track casks from filling to bottling
- Enforce minimum ageing periods
- Record volume and variety of each cask
- Maintain bottled litres by variety
- Prevent overfilling beyond 225 litres
- Only allow the cellarer to perform operations

## Functions

### fill(uint16 cask, uint8 variety, uint32 litres)

Fills a cask with cider. Cellarer only. Cask 1-64, variety 0-2, litres 1-225. Reverts if cask already holds cider.

### bottle(uint16 cask)

Bottles a cask of cider. Cellarer only. Reverts if empty or too young; empties the cask and adds its litres to bottledLitres[variety].

### topUp(uint16 cask, uint32 litres)

Adds cider to a filled cask without changing its fill time. Cellarer only. Reverts if the total would exceed 225 litres.

## Events

- `Filled(uint16 indexed cask, uint8 variety, uint32 litres)`
- `ToppedUp(uint16 indexed cask, uint32 litres)`
- `Bottled(uint16 indexed cask, uint8 variety, uint32 litres)`