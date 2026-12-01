export const abi = [
  {
    "name": "NewResolver",
    "type": "event",
    "inputs": [
      {
        "type": "bytes32",
        "name": "node",
        "indexed": true
      },
      {
        "type": "address",
        "name": "resolver"
      }
    ]
  },
  {
    "name": "NewOwner",
    "type": "event",
    "inputs": [
      {
        "type": "bytes32",
        "name": "node",
        "indexed": true
      },
      {
        "type": "bytes32",
        "name": "label",
        "indexed": true
      },
      {
        "type": "address",
        "name": "owner"
      }
    ]
  }
] as const;
