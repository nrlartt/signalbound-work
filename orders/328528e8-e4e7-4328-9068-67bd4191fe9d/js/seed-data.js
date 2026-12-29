(function () {
  'use strict';
  var packets = [
    { id: 'P001', name: 'Black Turtle Bean', crop: 'Bean', grams: 250, status: 'Stored' },
    { id: 'P002', name: 'Cherokee Wax Bean', crop: 'Bean', grams: 180, status: 'Low' },
    { id: 'P003', name: 'Red Fife Wheat', crop: 'Wheat', grams: 500, status: 'Stored' },
    { id: 'P004', name: 'Hard Red Winter Wheat', crop: 'Wheat', grams: 320, status: 'Reserved' },
    { id: 'P005', name: 'Brandywine Tomato', crop: 'Tomato', grams: 45, status: 'Stored' },
    { id: 'P006', name: 'San Marzano Tomato', crop: 'Tomato', grams: 60, status: 'Low' },
    { id: 'P007', name: 'Genovese Basil', crop: 'Herb', grams: 12, status: 'Stored' },
    { id: 'P008', name: 'Cilantro Santo', crop: 'Herb', grams: 18, status: 'Reserved' },
    { id: 'P009', name: 'Provider Bean', crop: 'Bean', grams: 210, status: 'Stored' },
    { id: 'P010', name: 'Cherry Tomato Mix', crop: 'Tomato', grams: 35, status: 'Low' }
  ];
  var tests = [
    { id: 'T001', packetId: 'P001', germinated: 18, sown: 20, date: '2025-03-02' },
    { id: 'T002', packetId: 'P003', germinated: 42, sown: 50, date: '2025-03-10' },
    { id: 'T003', packetId: 'P005', germinated: 7, sown: 10, date: '2025-03-15' },
    { id: 'T004', packetId: 'P007', germinated: 4, sown: 10, date: '2025-03-20' },
    { id: 'T005', packetId: 'P009', germinated: 23, sown: 25, date: '2025-03-25' },
    { id: 'T006', packetId: 'P006', germinated: 5, sown: 10, date: '2025-03-28' }
  ];
  var loans = [
    { id: 'L001', packetId: 'P004', grower: 'Mara Green', dueDate: '2025-04-15', returned: false },
    { id: 'L002', packetId: 'P008', grower: 'Tom Reed', dueDate: '2025-05-01', returned: false },
    { id: 'L003', packetId: 'P002', grower: 'Ava Stone', dueDate: '2025-03-01', returned: true },
    { id: 'L004', packetId: 'P010', grower: 'Leo Park', dueDate: '2025-06-10', returned: false }
  ];
  window.SeedData = { packets: packets, tests: tests, loans: loans };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.SeedData;
  }
})();