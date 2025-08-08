import AsyncStorage from '@react-native-async-storage/async-storage';
import { EggStock, Order } from '@/types';

const STOCKS_KEY = 'egg_stocks';
const ORDERS_KEY = 'orders';
const USER_ROLE_KEY = 'user_role';

export const StorageService = {
  // Egg Stocks
  async getStocks(): Promise<EggStock[]> {
    try {
      const stocks = await AsyncStorage.getItem(STOCKS_KEY);
      return stocks ? JSON.parse(stocks) : [];
    } catch (error) {
      console.error('Error getting stocks:', error);
      return [];
    }
  },

  async saveStock(stock: EggStock): Promise<void> {
    try {
      const stocks = await this.getStocks();
      const existingIndex = stocks.findIndex(s => s.id === stock.id);
      
      if (existingIndex >= 0) {
        stocks[existingIndex] = stock;
      } else {
        stocks.push(stock);
      }
      
      await AsyncStorage.setItem(STOCKS_KEY, JSON.stringify(stocks));
    } catch (error) {
      console.error('Error saving stock:', error);
    }
  },

  async updateStockQuantity(stockId: string, newQuantity: number): Promise<void> {
    try {
      const stocks = await this.getStocks();
      const stockIndex = stocks.findIndex(s => s.id === stockId);
      
      if (stockIndex >= 0) {
        stocks[stockIndex].traysAvailable = newQuantity;
        await AsyncStorage.setItem(STOCKS_KEY, JSON.stringify(stocks));
      }
    } catch (error) {
      console.error('Error updating stock quantity:', error);
    }
  },

  // Orders
  async getOrders(): Promise<Order[]> {
    try {
      const orders = await AsyncStorage.getItem(ORDERS_KEY);
      return orders ? JSON.parse(orders) : [];
    } catch (error) {
      console.error('Error getting orders:', error);
      return [];
    }
  },

  async saveOrder(order: Order): Promise<void> {
    try {
      const orders = await this.getOrders();
      const existingIndex = orders.findIndex(o => o.id === order.id);
      
      if (existingIndex >= 0) {
        orders[existingIndex] = order;
      } else {
        orders.push(order);
      }
      
      await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch (error) {
      console.error('Error saving order:', error);
    }
  },

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    try {
      const orders = await this.getOrders();
      const orderIndex = orders.findIndex(o => o.id === orderId);
      
      if (orderIndex >= 0) {
        orders[orderIndex].status = status;
        if (status === 'Delivered') {
          orders[orderIndex].deliveryDate = new Date();
        }
        await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  },

  async updatePaymentStatus(orderId: string, paymentStatus: Order['paymentStatus']): Promise<void> {
    try {
      const orders = await this.getOrders();
      const orderIndex = orders.findIndex(o => o.id === orderId);
      
      if (orderIndex >= 0) {
        orders[orderIndex].paymentStatus = paymentStatus;
        await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
      }
    } catch (error) {
      console.error('Error updating payment status:', error);
    }
  },

  // User Role
  async getUserRole(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(USER_ROLE_KEY);
    } catch (error) {
      console.error('Error getting user role:', error);
      return null;
    }
  },

  async setUserRole(role: string): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_ROLE_KEY, role);
    } catch (error) {
      console.error('Error setting user role:', error);
    }
  }
};