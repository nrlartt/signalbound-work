export const abi = [
  {
    "name": "Withdrawal",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "src",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "wad"
      }
    ]
  },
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
  }
] as const;
