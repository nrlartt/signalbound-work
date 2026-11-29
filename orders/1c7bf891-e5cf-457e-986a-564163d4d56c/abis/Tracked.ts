export const abi = [
  {
    "name": "Borrow",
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
        "type": "uint8",
        "name": "interestRateMode"
      },
      {
        "type": "uint256",
        "name": "borrowRate"
      },
      {
        "type": "uint16",
        "name": "referralCode",
        "indexed": true
      }
    ]
  },
  {
    "name": "Repay",
    "type": "event",
    "inputs": [
      {
        "type": "address",
        "name": "reserve",
        "indexed": true
      },
      {
        "type": "address",
        "name": "user",
        "indexed": true
      },
      {
        "type": "address",
        "name": "repayer",
        "indexed": true
      },
      {
        "type": "uint256",
        "name": "amount"
      },
      {
        "type": "bool",
        "name": "useATokens"
      }
    ]
  }
] as const;
