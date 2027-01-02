export function computeMinOut(expectedOut, slippageBps) {
  if (!Number.isInteger(expectedOut) || expectedOut < 0) {
    throw new Error('invalid expectedOut');
  }

  if (
    !Number.isInteger(slippageBps) ||
    slippageBps < 0 ||
    slippageBps > 5000
  ) {
    throw new Error('invalid slippageBps');
  }

  const deduction = Math.floor((expectedOut * slippageBps) / 10000);
  return {
    expectedOut,
    slippageBps,
    deduction,
    minOut: expectedOut - deduction
  };
}

export const calculateMinOut = computeMinOut;
export const minOut = computeMinOut;

export default computeMinOut;
