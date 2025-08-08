import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeInDown,
  FadeInRight,
} from 'react-native-reanimated';
import { Plus, Package, Clock, CircleCheck as CheckCircle, DollarSign, LogOut, User, X } from 'lucide-react-native';
import { Chrome as Home } from 'lucide-react-native';
import { EggStock, Order } from '@/types';
import { StorageService } from '@/services/storage';
import { AuthService } from '@/services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { StatusBadge } from '@/components/StatusBadge';
import { v4 as uuidv4 } from 'uuid';

export default function FarmerScreen() {
  const [stocks, setStocks] = useState<EggStock[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showAddStock, setShowAddStock] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders'>('inventory');
  const [user, setUser] = useState<any>(null);

  // Add Stock Form State
  const [farmerName, setFarmerName] = useState('John Smith Farm');
  const [traysAvailable, setTraysAvailable] = useState('');
  const [pricePerTray, setPricePerTray] = useState('');
  const [eggType, setEggType] = useState<'Regular' | 'Free Range' | 'Organic'>('Regular');
  const [description, setDescription] = useState('');

  useEffect(() => {
    loadData();
    loadUser();
  }, []);

  const loadUser = async () => {
    const currentUser = await AuthService.getCurrentUser();
    setUser(currentUser);
    if (currentUser?.farmName) {
      setFarmerName(currentUser.farmName);
    }
  };

  const loadData = async () => {
    const [stocksData, ordersData] = await Promise.all([
      StorageService.getStocks(),
      StorageService.getOrders(),
    ]);
    setStocks(stocksData);
    setOrders(ordersData);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAddStock = async () => {
    if (!traysAvailable || !pricePerTray) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const newStock: EggStock = {
      id: uuidv4(),
      farmerName,
      traysAvailable: parseInt(traysAvailable),
      pricePerTray: parseFloat(pricePerTray),
      eggType,
      description,
      dateAdded: new Date(),
    };

    await StorageService.saveStock(newStock);
    
    // Reload data to ensure consistency
    await loadData();
    
    // Reset form
    setTraysAvailable('');
    setPricePerTray('');
    setDescription('');
    setShowAddStock(false);
    
    Alert.alert('Success', 'Stock added successfully!');
  };

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    await StorageService.updateOrderStatus(orderId, newStatus);
    setOrders(prev => 
      prev.map(order => 
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };

  const deleteStock = async (stockId: string) => {
    Alert.alert(
      'Delete Stock',
      'Are you sure you want to delete this stock item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Get current stocks and filter out the deleted one
              const currentStocks = await StorageService.getStocks();
              const remainingStocks = currentStocks.filter(stock => stock.id !== stockId);
              
              // Clear all stocks and save only the remaining ones
              await AsyncStorage.removeItem('egg_stocks');
              for (const stock of remainingStocks) {
                await StorageService.saveStock(stock);
              }
              
              // Update local state
              setStocks(remainingStocks);
              
              Alert.alert('Success', 'Stock deleted successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete stock. Please try again.');
            }
          }
        }
      ]
    );
  };

  const confirmPayment = async (orderId: string) => {
    await StorageService.updatePaymentStatus(orderId, 'Received');
    // Remove the order from view after payment is confirmed
    setOrders(prev => prev.filter(order => order.id !== orderId));
    Alert.alert('Success', 'Payment confirmed!');
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await AuthService.logout();
            router.replace('/landing');
          }
        }
      ]
    );
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'Pending': return '#F59E0B';
      case 'In Transit': return '#3B82F6';
      case 'Delivered': return '#10B981';
      case 'Confirmed': return '#22C55E';
      default: return '#6B7280';
    }
  };

  const renderInventoryTab = () => (
    <View style={styles.tabContent}>
      <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
        <LinearGradient
          colors={['#F0FDF4', '#DCFCE7']}
          style={styles.headerGradient}
        >
          <Text style={styles.headerTitle}>🥚 Egg Inventory</Text>
          <Text style={styles.headerSubtitle}>Manage your fresh stock</Text>
          {user && (
            <Text style={styles.welcomeText}>Welcome, {user.name}!</Text>
          )}
        </LinearGradient>
        <AnimatedButton
          title="Add Stock"
          onPress={() => setShowAddStock(true)}
          icon={<Plus size={20} color="#fff" />}
          style={styles.addButton}
        />
      </Animated.View>

      {stocks.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(300)} style={styles.emptyState}>
          <Package size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No stock available</Text>
          <Text style={styles.emptyStateSubtext}>Add your first egg stock to get started</Text>
        </Animated.View>
      ) : (
        stocks.map((stock, index) => (
          <AnimatedCard key={stock.id} style={styles.stockCard} delay={index * 100}>
            <LinearGradient
              colors={['#FFFFFF', '#F8FAFC']}
              style={styles.cardGradient}
            >
              <View style={styles.stockHeader}>
                <View>
                  <Text style={styles.stockType}>{stock.eggType} Eggs</Text>
                  <Text style={styles.stockFarmer}>{stock.farmerName}</Text>
                </View>
                <View style={styles.priceContainer}>
                  <Text style={styles.stockPrice}>M{stock.pricePerTray}</Text>
                  <Text style={styles.priceLabel}>per tray</Text>
                </View>
              </View>
              
              <View style={styles.quantityContainer}>
                <View style={styles.quantityBadge}>
                  <Text style={styles.stockQuantity}>{stock.traysAvailable}</Text>
                  <Text style={styles.quantityLabel}>trays available</Text>
                </View>
              </View>
              
              {stock.description && (
                <Text style={styles.stockDescription}>{stock.description}</Text>
              )}
              
              <View style={styles.stockFooter}>
                <Text style={styles.stockDate}>
                  Added: {new Date(stock.dateAdded).toLocaleDateString()}
                </Text>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteStock(stock.id)}
                 activeOpacity={0.7}
                 hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <X size={16} color="#EF4444" />
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </AnimatedCard>
        ))
      )}
    </View>
  );

  const renderOrdersTab = () => (
    <View style={styles.tabContent}>
      <Animated.View entering={FadeInDown.delay(100)} style={styles.ordersHeader}>
        <LinearGradient
          colors={['#FEF3C7', '#FDE68A']}
          style={styles.headerGradient}
        >
          <Text style={styles.headerTitle}>📦 Incoming Orders</Text>
          <Text style={styles.headerSubtitle}>Track and manage deliveries</Text>
        </LinearGradient>
      </Animated.View>
      
      {orders.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(300)} style={styles.emptyState}>
          <Clock size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No orders yet</Text>
          <Text style={styles.emptyStateSubtext}>Orders will appear here when customers place them</Text>
        </Animated.View>
      ) : (
        orders.map((order, index) => (
          <AnimatedCard key={order.id} style={styles.orderCard} delay={index * 100}>
            <LinearGradient
              colors={['#FFFFFF', '#F8FAFC']}
              style={styles.cardGradient}
            >
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderCustomer}>{order.customerName}</Text>
                  <Text style={styles.orderPhone}>📞 {order.customerPhone}</Text>
                </View>
                <StatusBadge status={order.status} />
              </View>
              
              <View style={styles.orderDetailsContainer}>
                <View style={styles.orderDetailItem}>
                  <Text style={styles.orderDetailLabel}>Quantity</Text>
                  <Text style={styles.orderDetailValue}>{order.quantity} trays</Text>
                </View>
                <View style={styles.orderDetailItem}>
                  <Text style={styles.orderDetailLabel}>Total</Text>
                  <Text style={styles.orderDetailValue}>M{order.totalAmount}</Text>
                </View>
                <View style={styles.orderDetailItem}>
                  <Text style={styles.orderDetailLabel}>Payment</Text>
                  <Text style={styles.orderDetailValue}>{order.paymentMethod}</Text>
                </View>
              </View>
              
              <View style={styles.addressContainer}>
                <Text style={styles.addressLabel}>📍 Delivery Address</Text>
                <Text style={styles.orderAddress}>{order.deliveryAddress}</Text>
              </View>
              
              <View style={styles.orderActions}>
                {order.status === 'Pending' && (
                  <AnimatedButton
                    title="Start Delivery"
                    onPress={() => updateOrderStatus(order.id, 'In Transit')}
                    variant="secondary"
                    style={styles.actionButton}
                  />
                )}
                {order.status === 'In Transit' && (
                  <AnimatedButton
                    title="Mark Delivered"
                    onPress={() => updateOrderStatus(order.id, 'Delivered')}
                    variant="success"
                    style={styles.actionButton}
                  />
                )}
                {order.status === 'Delivered' && order.paymentStatus === 'Pending' && (
                  <AnimatedButton
                    title="Confirm Payment"
                    onPress={() => confirmPayment(order.id)}
                    variant="primary"
                    icon={<DollarSign size={16} color="#fff" />}
                    style={styles.actionButton}
                  />
                )}
                {order.paymentStatus === 'Received' && (
                  <Animated.View entering={FadeInRight} style={styles.completedBadge}>
                    <CheckCircle size={16} color="#22C55E" />
                    <Text style={styles.completedText}>Payment Received</Text>
                  </Animated.View>
                )}
              </View>
            </LinearGradient>
          </AnimatedCard>
        ))
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with user info and logout */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.homeButton} onPress={() => router.push('/')}>
          <Home size={20} color="#22C55E" />
        </TouchableOpacity>
        <View style={styles.userInfo}>
          <User size={20} color="#22C55E" />
          <Text style={styles.userInfoText}>{user?.name || 'Farmer'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'inventory' && styles.activeTab]}
          onPress={() => setActiveTab('inventory')}
        >
          <Text style={[styles.tabText, activeTab === 'inventory' && styles.activeTabText]}>
            Inventory
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orders' && styles.activeTab]}
          onPress={() => setActiveTab('orders')}
        >
          <Text style={[styles.tabText, activeTab === 'orders' && styles.activeTabText]}>
            Orders ({orders.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {activeTab === 'inventory' ? renderInventoryTab() : renderOrdersTab()}
      </ScrollView>

      {/* Add Stock Modal */}
      <Modal
        visible={showAddStock}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddStock(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add Egg Stock</Text>
            <TouchableOpacity onPress={handleAddStock}>
              <Text style={styles.saveText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Farmer Name</Text>
              <TextInput
                style={styles.input}
                value={farmerName}
                onChangeText={setFarmerName}
                placeholder="Your farm name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Number of Trays *</Text>
              <TextInput
                style={styles.input}
                value={traysAvailable}
                onChangeText={setTraysAvailable}
                placeholder="e.g. 20"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Price per Tray (M) *</Text>
              <TextInput
                style={styles.input}
                value={pricePerTray}
                onChangeText={setPricePerTray}
                placeholder="e.g. 45.00"
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Egg Type</Text>
              <View style={styles.typeButtons}>
                {(['Regular', 'Free Range', 'Organic'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      eggType === type && styles.activeTypeButton
                    ]}
                    onPress={() => setEggType(type)}
                  >
                    <Text style={[
                      styles.typeButtonText,
                      eggType === type && styles.activeTypeButtonText
                    ]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Additional details about your eggs..."
                multiline
                numberOfLines={3}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F9FF',
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  homeButton: {
    padding: 8,
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    justifyContent: 'center',
  },
  userInfoText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  logoutButton: {
    padding: 8,
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: '#22C55E',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#22C55E',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  ordersHeader: {
    marginBottom: 24,
  },
  headerGradient: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  welcomeText: {
    fontSize: 14,
    color: '#16A34A',
    fontWeight: '500',
    marginTop: 4,
  },
  addButton: {
    alignSelf: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  stockCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  cardGradient: {
    padding: 20,
  },
  stockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  stockType: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  stockPrice: {
    fontSize: 24,
    fontWeight: '800',
    color: '#22C55E',
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  stockFarmer: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  quantityContainer: {
    marginBottom: 16,
  },
  quantityBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  stockQuantity: {
    fontSize: 18,
    fontWeight: '700',
    color: '#15803D',
  },
  quantityLabel: {
    fontSize: 12,
    color: '#16A34A',
    fontWeight: '500',
  },
  stockDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  stockFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockDate: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  orderCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderCustomer: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  orderPhone: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  orderDetailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
  },
  orderDetailItem: {
    alignItems: 'center',
  },
  orderDetailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 4,
  },
  orderDetailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  addressContainer: {
    marginBottom: 20,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  orderAddress: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
  },
  orderActions: {
    marginTop: 16,
  },
  actionButton: {
    width: '100%',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  completedText: {
    color: '#22C55E',
    fontWeight: '700',
    fontSize: 16,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
   paddingVertical: 10,
   paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
   minHeight: 36,
   minWidth: 80,
   justifyContent: 'center',
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  cancelText: {
    fontSize: 16,
    color: '#6B7280',
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#22C55E',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  activeTypeButton: {
    backgroundColor: '#F0FDF4',
    borderColor: '#22C55E',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  activeTypeButtonText: {
    color: '#22C55E',
  },
});