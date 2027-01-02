import { computeMinOut } from './minOut.mjs';

export { computeMinOut, calculateMinOut, minOut } from './minOut.mjs';
export default computeMinOut;

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(computeMinOut(1000, 50), null, 2));
}
