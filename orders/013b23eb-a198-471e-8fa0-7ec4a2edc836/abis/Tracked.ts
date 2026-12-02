export const abi = [
  {
    "name": "Supply",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "reserve",
        "indexed": true
      },
      {
        "type": "address",
        "name": "user"
      },
      {
        "type": "address",
        "name": "onBehalfOf",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "amount"
      },
      {
        "type": "uint16",
        "name": "referralCode",
        "indexed": true
      }
    ]
  }
] as const;
