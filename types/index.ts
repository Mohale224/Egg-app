export interface EggStock {
  id: string;
  farmerName: string;
  traysAvailable: number;
  pricePerTray: number;
  eggType: 'Regular' | 'Free Range' | 'Organic';
  description?: string;
  dateAdded: Date;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  eggStockId: string;
  quantity: number;
  totalAmount: number;
  deliveryAddress: string;
  deliveryCoordinates?: {
    latitude: number;
    longitude: number;
  };
  paymentMethod: 'Cash' | 'MPESA' | 'EFT';
  status: 'Pending' | 'In Transit' | 'Delivered' | 'Confirmed';
  paymentStatus: 'Pending' | 'Received';
  orderDate: Date;
  deliveryDate?: Date;
  notes?: string;
}

export interface DeliveryUpdate {
  orderId: string;
  status: Order['status'];
  timestamp: Date;
  note?: string;
}

export type UserRole = 'farmer' | 'customer';