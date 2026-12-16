# Comparative risk & architecture report: Ethereum DeFi lending designs

## Observations

OBSERVATION: Compound III is an EVM-compatible protocol that enables supplying crypto assets as collateral in order to borrow the base asset, and accounts can earn interest by supplying the base asset. (source: https://docs.compound.xyz/)

OBSERVATION: The initial deployment of Compound III is on Ethereum and the base asset is USDC. (source: https://docs.compound.xyz/)

OBSERVATION: Compound III documentation includes sections on Interest Rates, Collateral & Borrowing, Liquidation, Account Management, Protocol Rewards, ERC-4626 Wrapper, Governance, Helper Functions, Introduction, Networks, Protocol Contracts, Developer Resources, and Security. (source: https://docs.compound.xyz/)

OBSERVATION: cUSDCv3 is the main proxy contract for interacting with the first Compound III market; its address is fixed and independent from future upgrades to the market. (source: https://docs.compound.xyz/)

OBSERVATION: cUSDCv3 Implementation is an OpenZeppelin TransparentUpgradeableProxy contract. (source: https://docs.compound.xyz/)

OBSERVATION: The Configurator is a proxy contract used to set and update parameters of a Comet proxy contract, and it deploys implementations of the Comet logic contract according to its configuration. (source: https://docs.compound.xyz/)

OBSERVATION: The Configurator Implementation can also be upgraded to support unforeseen changes to the protocol. (source: https://docs.compound.xyz/)

OBSERVATION: Proxy Admin is the admin of the Comet and Configurator proxy contracts and is a ProxyAdmin as recommended/implemented by OpenZeppelin according to their upgradeability pattern. (source: https://docs.compound.xyz/)

OBSERVATION: Comet Factory is the factory contract capable of producing instances of the Comet implementation/logic contract, and is invoked by the Configurator. (source: https://docs.compound.xyz/)

OBSERVATION: Compound III documentation includes a guide titled "Creating a Compound III Liquidator." (source: https://docs.compound.xyz/)

OBSERVATION: Morpho Docs describe Morpho as an open credit network, with products including Earn, Borrow, SDK, contract, curator, institution, and AI-agent guides. (source: https://docs.morpho.org/get-started/)

OBSERVATION: Morpho Connect provides APIs and tools to build earn and borrow products on Morpho without writing onchain transaction logic. (source: https://docs.morpho.org/get-started/)

OBSERVATION: Morpho offers a TypeScript SDK and Smart contracts for building closer to the protocol. (source: https://docs.morpho.org/get-started/)

OBSERVATION: Morpho has use cases for app builders (Integrate Earn, Integrate Borrow), vault curators (Create a vault, Setup vault roles), protocol developers (Explore contracts), and institutions (Explore institutional use cases). (source: https://docs.morpho.org/get-started/)

OBSERVATION: Morpho offers AI-agent integrations including Morpho MCP and Morpho Skills. (source: https://docs.morpho.org/get-started/)

OBSERVATION: Source 1 was not read; status failed, HTTP 404. (source: worker fetch result for source 1)

## Inferences

INFERENCE: Compound III (Comet) is structured around a single initial market (cUSDCv3) on Ethereum with USDC as the base asset, rather than a multi-asset pooled lending market at launch. (source: https://docs.compound.xyz/)

INFERENCE: Compound III has upgradeable governance through the Configurator proxy and Proxy Admin, meaning protocol parameters and logic can be changed after deployment. (source: https://docs.compound.xyz/)

INFERENCE: Compound III documents liquidation as a distinct operational area and provides a liquidator-building guide, indicating liquidation incentives and bad-debt handling are part of the protocol design. (source: https://docs.compound.xyz/)

INFERENCE: Morpho Blue is positioned as part of an open credit network with vaults, curators, and institutional use cases, suggesting a vault-based or isolated-market architecture rather than a single pooled design, but the fetched excerpt does not state the collateral isolation model explicitly. (source: https://docs.morpho.org/get-started/)

INFERENCE: Because only Compound III and Morpho documentation excerpts were fetched, and no Aave v3 source was retrieved, a sourced three-way comparison across isolated vs pooled collateral risk, liquidation incentive and bad-debt handling, oracle dependency & governance mutability, and capital efficiency trade-offs cannot be completed from the fetched sources. (source: worker fetch result for source 1; https://docs.compound.xyz/; https://docs.morpho.org/get-started/)

## Unread sources and limitations

UNKNOWN: Source 1 was not read (HTTP 404); the requested fact remains unknown. (source: worker fetch result for source 1)

UNKNOWN: No Aave v3 documentation was fetched, so Aave v3 architecture, collateral risk model, liquidation mechanics, oracle dependency, governance mutability, and capital efficiency characteristics cannot be reported from verified public sources in this step. (source: worker fetch result for source 1)

UNKNOWN: The fetched Morpho excerpt does not specify isolated vs pooled collateral risk, liquidation incentive mechanics, bad-debt handling, oracle dependency, or capital efficiency trade-offs for Morpho Blue. (source: https://docs.morpho.org/get-started/)

UNKNOWN: The fetched Compound III excerpt does not state specific liquidation incentive percentages, bad-debt handling procedures, oracle dependencies, or capital efficiency parameters. (source: https://docs.compound.xyz/)

## Sources

https://docs.compound.xyz/
https://docs.morpho.org/get-started/