(function () {
  'use strict';
  const WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER = '0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER = '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const FEE = 3000;
  const RPC = 'https://ethereum-sepolia-rpc.publicnode.com';

  function padWord(value) {
    return BigInt(value).toString(16).padStart(64, '0');
  }

  function parseEthAmount(text) {
    let value = String(text || '').trim();
    if (!/^\d+(\.\d{1,18})?$/.test(value)) throw new Error('Invalid ETH amount');
    const parts = value.split('.');
    const whole = parts[0] || '0';
    const fraction = (parts[1] || '').padEnd(18, '0');
    const amount = BigInt(whole) * 10n ** 18n + BigInt(fraction || '0');
    if (amount < 10n ** 14n) throw new Error('Amount below minimum');
    return amount;
  }

  function occupancy(gasUsed, gasLimit) {
    return Number(BigInt(gasUsed) * 100n / BigInt(gasLimit));
  }

  function slippageBps(occupancyPercent) {
    const value = Number(occupancyPercent);
    if (value <= 50) return 20;
    if (value <= 80) return 50;
    return 100;
  }

  function amountOutMinimum(quote, bps) {
    return (BigInt(quote) * (10000n - BigInt(bps))) / 10000n;
  }

  function encodeQuoteExactInputSingle(amountIn) {
    return '0xc6a5026a' +
      padWord(WETH) + padWord(USDC) + padWord(amountIn) + padWord(FEE) + padWord(0);
  }

  function encodeExactInputSingle(params) {
    return '0x04e45aaf' +
      padWord(params.tokenIn || WETH) +
      padWord(params.tokenOut || USDC) +
      padWord(params.fee || FEE) +
      padWord(params.recipient) +
      padWord(params.amountIn) +
      padWord(params.amountOutMinimum) +
      padWord(0);
  }

  function reviewSwap(input) {
    return {
      contract: ROUTER,
      value: input.amountIn,
      calldata: encodeExactInputSingle(input),
      amountOutMinimum: input.amountOutMinimum,
      occupancy: input.occupancy,
      slippageBps: input.slippageBps,
      blockNumber: input.blockNumber
    };
  }

  function blockChart(blocks, maximum) {
    return blocks.map(function (block) {
      return {
        number: block.number,
        occupancy: occupancy(block.gasUsed, block.gasLimit),
        exceedsMaximum: occupancy(block.gasUsed, block.gasLimit) > maximum
      };
    });
  }

  const api = {
    WETH: WETH,
    USDC: USDC,
    QUOTER: QUOTER,
    ROUTER: ROUTER,
    FEE: FEE,
    RPC: RPC,
    parseEthAmount: parseEthAmount,
    occupancy: occupancy,
    slippageBps: slippageBps,
    amountOutMinimum: amountOutMinimum,
    encodeQuoteExactInputSingle: encodeQuoteExactInputSingle,
    encodeExactInputSingle: encodeExactInputSingle,
    reviewSwap: reviewSwap,
    blockChart: blockChart
  };

  window.Iridescence = window.Iridescence || {};
  window.Iridescence.Swap = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
