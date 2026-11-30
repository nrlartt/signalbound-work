export const abi = [
  {
    "name": "Approval",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "src",
        "indexed": true
      },
      {
        "type": "address",
        "name": "guy",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "wad"
      }
    ]
  }
] as const;
