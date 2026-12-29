(function(){
  'use strict';
  window.SilverData = {
    guildName: 'Silverplate Daguerreotype Guild',
    storageKeys: {
      plates: 'silverplate.plates',
      conservation: 'silverplate.conservation',
      membership: 'silverplate.membership',
      wallet: 'silverplate.wallet'
    },
    pages: [
      { href: 'index.html', label: 'Guild Hall' },
      { href: 'plates.html', label: 'Plates' },
      { href: 'conservation.html', label: 'Conservation' },
      { href: 'membership.html', label: 'Membership' },
      { href: 'archive.html', label: 'Archive' }
    ],
    sizes: ['sixth-plate', 'quarter-plate', 'half-plate'],
    methods: ['air bulb', 'dry brush', 'specialist referral'],
    plates: [
      { id: 'plate-001', sitter: 'Eleanor Vance', year: 1849, size: 'sixth-plate', tarnish: 2 },
      { id: 'plate-002', sitter: 'Thomas Blackwell', year: 1851, size: 'quarter-plate', tarnish: 4 },
      { id: 'plate-003', sitter: 'Margaret Hale', year: 1847, size: 'half-plate', tarnish: 1 },
      { id: 'plate-004', sitter: 'James Whitfield', year: 1853, size: 'sixth-plate', tarnish: 3 },
      { id: 'plate-005', sitter: 'Catherine Doyle', year: 1845, size: 'quarter-plate', tarnish: 5 },
      { id: 'plate-006', sitter: 'Henry Ashford', year: 1850, size: 'half-plate', tarnish: 0 },
      { id: 'plate-007', sitter: 'Lucy Pemberton', year: 1848, size: 'sixth-plate', tarnish: 2 }
    ],
    conservationSessions: [],
    chain: {
      id: 11155111,
      name: 'Sepolia',
      rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
      rpcTimeoutMs: 8000
    },
    weth: {
      address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
      depositSelector: '0xd0e30db0',
      balanceOfSelector: '0x70a08231'
    },
    pledgeTemplate: 'I will protect silver plates from light and damp — {address} — {date}'
  };
})();