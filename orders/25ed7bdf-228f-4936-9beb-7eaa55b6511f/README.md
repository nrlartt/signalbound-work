# ThreadLot documentation

## Purpose

This documentation set describes ThreadLot, a Solidity contract whose complete interface is given in the paid brief. It covers how to register a lot, retire a lot, read lot information, handle errors, listen to events, and encode the colour used by the contract.

## Audience

The primary audiences are developers integrating with ThreadLot and non-technical binders who need to understand how colours and ply are represented. The binder guide is written for readers without Solidity experience.

## What this step did

This step wrote README.md plus the pages under docs/ that the brief calls for, with real prose and headings. Examples, where given, use ethers v6 and say so.

## What this step did not do

This step did not deploy the contract, because no deployed address is specified. It did not set a licence or compiler settings, because neither is specified. It did not write any source code beyond documentation.

## Open questions

- The brief does not state a licence for this documentation or the contract.
- The brief does not state compiler settings.
- The brief does not state a deployed address.
- The brief does not state how lot numbers behave after retirement, or whether retired lot numbers can be reused.
- The brief does not state whether lotInfo reverts or returns default values for an unknown lot, beyond naming the error UnknownLot.