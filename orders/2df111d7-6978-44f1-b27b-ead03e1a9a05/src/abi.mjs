import { parseAbiItem } from 'viem';

export const checkedInEvent = parseAbiItem('event CheckedIn(address,uint32,uint32,bytes32,uint64)');
export const checkedInAbi = [checkedInEvent];
