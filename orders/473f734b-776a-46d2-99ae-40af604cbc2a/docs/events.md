# Events

## Claimed

Emitted when a name is claimed.

- bytes32 indexed name
- address indexed owner

## Transferred

Emitted when ownership moves from one address to another.

- bytes32 indexed name
- address indexed from
- address indexed to

## Renounced

Emitted when an owner frees a name.

- bytes32 indexed name
- address indexed owner

## How a client subscribes

Samples use ethers v6. A client creates a provider, attaches a contract interface with the events above, and calls queryFilter or on to listen for logs. Because name, owner, from and to are indexed, they appear as topics and can be filtered by the client.

### Example subscription pattern

```js
const filter = contract.filters.Claimed(null, null)
const logs = await provider.queryFilter(filter)
```

The same pattern applies to Transferred and Renounced, using the corresponding filter and indexed parameters.

## Open questions

- The brief does not state a contract address to subscribe to.
- The brief does not state a provider URL or network.
- The brief does not state a licence.
- The brief does not state compiler settings.