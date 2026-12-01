# Events

This page describes the CultureBank events and how a front end would subscribe to them.

## Deposited

`Deposited(uint256 indexed n, bytes32 indexed strainHash, address depositor)`

Emitted when a deposit is created.

## Cited

`Cited(uint256 indexed n, address citer)`

Emitted when a deposit is cited.

## Subscribing with ethers v6

Code samples use ethers v6.

A front end can listen for events using the contract object returned by ethers.

```javascript
import { ethers } from 'ethers';

const contract = new ethers.Contract(address, abi, provider);

contract.on('Deposited', (n, strainHash, depositor, event) => {
  console.log('Deposit', n.toString(), 'by', depositor);
});

contract.on('Cited', (n, citer, event) => {
  console.log('Deposit', n.toString(), 'cited by', citer);
});
```

### Open questions

- The brief does not state the contract address or ABI source.
- The brief does not state which provider to use.
- The brief does not state whether to use `on`, `once`, `queryFilter` or `getLogs`.
- The brief does not state how to handle reconnection or missed events.
- The brief does not state whether indexed topics should be filtered client-side or by the provider.