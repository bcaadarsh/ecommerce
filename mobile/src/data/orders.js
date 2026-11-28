
export const ORDER_STAGES = [
  'Order placed',
  'Admin approved',
  'Preparing order',
  'Out for delivery',
  'Delivered',
];

export const SAMPLE_ORDERS = [
  {
    id: 'MKP-1001',
    date: '24 Nov 2026',
    delivery: '25 Nov 2026',
    status: 'Preparing order',
    total: 1050,
    items: [
      { name: 'Cotton Dressing', quantity: 10, price: 45 },
      { name: 'Sterile Gauze', quantity: 10, price: 60 },
    ],
  },
  {
    id: 'MKP-1002',
    date: '23 Nov 2026',
    delivery: '24 Nov 2026',
    status: 'Delivered',
    total: 1500,
    items: [
      { name: 'Digital Thermometer', quantity: 10, price: 150 },
    ],
  },
  {
    id: 'MKP-1003',
    date: '24 Nov 2026',
    delivery: 'Awaiting confirmation',
    status: 'Order placed',
    total: 640,
    items: [
      { name: 'Medical Gloves', quantity: 2, price: 320 },
    ],
  },
];
