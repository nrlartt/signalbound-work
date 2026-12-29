export const abi = [
  {
    "name": "AnswerUpdated",
    "type": "event",
    "inputs": [
      {
        "type": "int256",
        "name": "current",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "roundId",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "updatedAt"
      }
    ]
  },
  {
    "name": "NewRound",
    "type": "event",
    "inputs": [
      {
        "type": "uint256",
        "name": "roundId",
        "indexed": true
      },
      {
        "type": "address",
        "name": "startedBy",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "startedAt"
      }
    ]
  }
] as const;
