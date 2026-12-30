export const rupees = (amount: number): string => `₹${amount.toLocaleString('en-IN')}`;

export const roads = (count: number): string => `${count} ${count === 1 ? 'road' : 'roads'}`;
