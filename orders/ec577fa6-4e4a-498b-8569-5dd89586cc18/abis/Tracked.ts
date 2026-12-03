export const abi = [
  {
    "name": "Initialize",
    "type": "event",
    "inputs": [
      {
        "type": "bytes32",
        "name": "id",
        "indexed": true
      },
      {
        "type": "address",
        "name": "currency0",
        "indexed": true
      },
      {
        "type": "address",
        "name": "currency1",
        "indexed": true
      },
      {
        "type": "uint24",
        "name": "fee"
      },
      {
        "type": "int24",
        "name": "tickSpacing"
      },
      {
        "type": "address",
        "name": "hooks"
      },
      {
        "type": "uint160",
        "name": "sqrtPriceX96"
      },
      {
        "type": "int24",
        "name": "tick"
      }
    ]
  }
] as const;
