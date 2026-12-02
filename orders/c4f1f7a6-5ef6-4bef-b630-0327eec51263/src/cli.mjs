import { readyOn, turnsDue, nextTurn, layLabel } from './lay.mjs';

const [, , command, ...args] = process.argv;

switch (command) {
  case 'readyOn':
    console.log(readyOn(args[0], args[1]));
    break;
  case 'turnsDue':
    console.log(turnsDue(args[0], args[1], args[2]));
    break;
  case 'nextTurn':
    console.log(nextTurn(args[0], args[1]));
    break;
  case 'layLabel':
    console.log(layLabel(Number(args[0])));
    break;
  default:
    console.error('Usage: node src/cli.mjs <command> [args]');
    process.exit(1);
}