export const abi = [
  {
    "name": "Transfer",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "src",
        "indexed": true
      },
      {
        "type": "address",
        "name": "dst",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "wad"
      }
    ]
  },
  {
    "name": "Deposit",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "dst",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "wad"
      }
    ]
  }
] as const;
