export const abi = [
  {
    "name": "PoolCreated",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "token0",
        "indexed": true
      },
      {
        "type": "address",
        "name": "token1",
        "indexed": true
      },
      {
        "type": "uint24",
        "name": "fee",
        "indexed": true
      },
      {
        "type": "int24",
        "name": "tickSpacing"
      },
      {
        "type": "address",
        "name": "pool"
      }
    ]
  }
] as const;
