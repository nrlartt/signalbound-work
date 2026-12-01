pragma solidity ^0.8.24;

contract BrineTank {
  uint32 public capacityLitres;
  uint16 public minSaltPermille;

  // volume in litres, saltUnits = sum(litres * permille) for exact averaging
  uint32 public volume;
  uint32 public saltUnits;

  // ghost: total topped and total drawn (for invariant B4)
  uint32 public totalTopped;
  uint32 public totalDrawn;

  event Top(uint32 indexed litres, uint16 saltPermille, uint32 saltUnitsAdded);
  event Draw(uint32 indexed litres, uint32 saltUnitsRemoved, uint32 newVolume, uint32 newSaltUnits);
  event ConcentrationChanged(uint32 volume, uint32 saltUnits, uint16 concentration);

  constructor(uint32 _capacityLitres, uint16 _minSaltPermille) {
    capacityLitres = _capacityLitres;
    minSaltPermille = _minSaltPermille;
  }

  function top(uint32 litres, uint16 saltPermille) external {
    require(litres > 0, "ZeroLitres");
    require(saltPermille <= 400, "BadSalt");
    require(volume + litres <= capacityLitres, "Overfill");

    uint32 saltAdded = litres * saltPermille;
    saltUnits += saltAdded;
    volume += litres;
    totalTopped += litres;

    emit Top(litres, saltPermille, saltAdded);
  }

  function draw(uint32 litres) external {
    require(volume >= litres, "Underflow");

    // Remove proportionally from saltUnits before subtracting volume
    // saltUnits * litres / volume rounds down to the removed salt
    uint32 saltRemoved = (saltUnits * litres) / volume;
    saltUnits -= saltRemoved;
    volume -= litres;
    totalDrawn += litres;

    emit Draw(litres, saltRemoved, volume, saltUnits);
  }

  function usable() external view returns (bool) {
    if (volume == 0) return true;
    uint16 conc = uint16(saltUnits / volume);
    return conc >= minSaltPermille;
  }

  // View of current concentration (rounded down)
  function concentration() external view returns (uint16) {
    if (volume == 0) return 0;
    return uint16(saltUnits / volume);
  }
}
