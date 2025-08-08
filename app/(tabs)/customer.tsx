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
import { ShoppingCart, MapPin, Phone, CreditCard, Clock, CircleCheck as CheckCircle2, LogOut, User, X } from 'lucide-react-native';
import { Chrome as Home } from 'lucide-react-native';
import { EggStock, Order } from '@/types';
import { StorageService } from '@/services/storage';
import { LocationService } from '@/services/locationService';
import { AuthService } from '@/services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { StatusBadge } from '@/components/StatusBadge';
import { v4 as uuidv4 } from 'uuid';

export default function CustomerScreen() {
  const [stocks, setStocks] = useState<EggStock[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedStock, setSelectedStock] = useState<EggStock | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'browse' | 'orders'>('browse');
  const [user, setUser] = useState<any>(null);

  // Order Form State
  const [customerName, setCustomerName] = useState('Mohale Malebanye');
  const [customerPhone, setCustomerPhone] = useState('+266 6394 6633');
  const [quantity, setQuantity] = useState('1');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'MPESA' | 'EFT'>('Cash');
  const [notes, setNotes] = useState('');

  // EFT Payment Form State
  const [showEFTForm, setShowEFTForm] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');

  useEffect(() => {
    loadData();
    loadUser();
  }, []);

  const loadUser = async () => {
    const currentUser = await AuthService.getCurrentUser();
    setUser(currentUser);
    if (currentUser?.name) {
      setCustomerName(currentUser.name);
    }
    if (currentUser?.phone) {
      setCustomerPhone(currentUser.phone);
    }
  };

  const loadData = async () => {
    const [stocksData, ordersData] = await Promise.all([
      StorageService.getStocks(),
      StorageService.getOrders(),
    ]);
    // Show all stocks with available quantity > 0
    const availableStocks = stocksData.filter(stock => stock.traysAvailable > 0);
    setStocks(availableStocks);
    // Filter out orders that are confirmed and payment is received
    const activeOrders = ordersData.filter(order => 
      !(order.status === 'Confirmed' && order.paymentStatus === 'Received')
    );
    setOrders(activeOrders);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleOrderPress = (stock: EggStock) => {
    setSelectedStock(stock);
    setQuantity('1');
    setShowOrderModal(true);
  };

  const getCurrentLocation = async () => {
    const location = await LocationService.getCurrentLocation();
    if (location) {
      const address = await LocationService.reverseGeocode(
        location.coords.latitude,
        location.coords.longitude
      );
      setDeliveryAddress(address);
    } else {
      Alert.alert('Error', 'Could not get your location. Please enter your address manually.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedStock || !customerName || !customerPhone || !deliveryAddress || !quantity) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Validate EFT payment details if EFT is selected
    if (paymentMethod === 'EFT' && (!bankName || !accountNumber || !accountHolder || !referenceNumber)) {
      Alert.alert('Error', 'Please fill in all EFT payment details');
      return;
    }

    const quantityNum = parseInt(quantity);
    if (quantityNum > selectedStock.traysAvailable) {
      Alert.alert('Error', 'Not enough stock available');
      return;
    }

    const totalAmount = quantityNum * selectedStock.pricePerTray;

    const newOrder: Order = {
      id: uuidv4(),
      customerId: 'customer-1', // In a real app, this would be the authenticated user ID
      customerName,
      customerPhone,
      eggStockId: selectedStock.id,
      quantity: quantityNum,
      totalAmount,
      deliveryAddress,
      paymentMethod,
      status: 'Pending',
      paymentStatus: paymentMethod === 'EFT' ? 'Received' : 'Pending', // EFT is pre-paid
      orderDate: new Date(),
      notes: notes || undefined,
    };

    // Save order
    await StorageService.saveOrder(newOrder);
    
    // Update stock quantity
    await StorageService.updateStockQuantity(
      selectedStock.id,
      selectedStock.traysAvailable - quantityNum
    );

    setOrders(prev => [...prev, newOrder]);
    setStocks(prev => 
      prev.map(stock => 
        stock.id === selectedStock.id 
          ? { ...stock, traysAvailable: stock.traysAvailable - quantityNum }
          : stock
      ).filter(stock => stock.traysAvailable > 0)
    );

    setShowOrderModal(false);
    setNotes('');
    // Reset EFT form
    setBankName('');
    setAccountNumber('');
    setAccountHolder('');
    setReferenceNumber('');
    setShowEFTForm(false);
    
    const successMessage = paymentMethod === 'EFT' 
      ? 'Order placed successfully! Payment confirmed via EFT.'
      : 'Order placed successfully! Payment will be collected on delivery.';
    Alert.alert('Success', successMessage);
  };

  const confirmDelivery = async (orderId: string) => {
    await StorageService.updateOrderStatus(orderId, 'Confirmed');
    // Update local state to show confirmed status
    setOrders(prev => 
      prev.map(order => 
        order.id === orderId ? { ...order, status: 'Confirmed' } : order
      )
    );
    Alert.alert('Success', 'Delivery confirmed! The farmer will now confirm payment.');
  };

  const cancelOrder = async (orderId: string) => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              // Find the order to get stock info for restoration
              const orderToCancel = orders.find(o => o.id === orderId);
              if (orderToCancel) {
                // Get current stock and restore quantity
                const currentStocks = await StorageService.getStocks();
                const stockToUpdate = currentStocks.find(s => s.id === orderToCancel.eggStockId);
                if (stockToUpdate) {
                  await StorageService.updateStockQuantity(
                    orderToCancel.eggStockId,
                    stockToUpdate.traysAvailable + orderToCancel.quantity
                  );
                }
              }
              
              // Remove order from storage
              const currentOrders = await StorageService.getOrders();
              const remainingOrders = currentOrders.filter(order => order.id !== orderId);
              await AsyncStorage.removeItem('orders');
              for (const order of remainingOrders) {
                await StorageService.saveOrder(order);
              }
              
              // Remove order from local state
              setOrders(prev => prev.filter(order => order.id !== orderId));
              
              // Reload data to ensure consistency
              await loadData();
              
              Alert.alert('Success', 'Order cancelled successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel order. Please try again.');
            }
          }
        }
      ]
    );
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

  const renderBrowseTab = () => (
    <View style={styles.tabContent}>
      <Animated.View entering={FadeInDown.delay(100)} style={styles.browseHeader}>
        <LinearGradient
          colors={['#EFF6FF', '#DBEAFE']}
          style={styles.headerGradient}
        >
          <Text style={styles.headerTitle}>🛒 Fresh Eggs Available</Text>
          <Text style={styles.headerSubtitle}>Order directly from local farmers</Text>
          {user && (
            <Text style={styles.welcomeText}>Welcome, {user.name}!</Text>
          )}
        </LinearGradient>
      </Animated.View>
      
      {stocks.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(300)} style={styles.emptyState}>
          <ShoppingCart size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No eggs available</Text>
          <Text style={styles.emptyStateSubtext}>Check back later for fresh stock</Text>
        </Animated.View>
      ) : (
        stocks.map((stock, index) => (
          <AnimatedCard 
            key={stock.id} 
            style={styles.stockCard} 
            delay={index * 100}
            onPress={() => handleOrderPress(stock)}
          >
            <LinearGradient
              colors={['#FFFFFF', '#F8FAFC']}
              style={styles.cardGradient}
            >
            <View style={styles.stockHeader}>
              <View>
                <Text style={styles.stockType}>{stock.eggType} Eggs</Text>
                <Text style={styles.stockFarmer}>From: {stock.farmerName}</Text>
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
            
            <AnimatedButton
              title="Order Now"
              onPress={() => handleOrderPress(stock)}
              icon={<ShoppingCart size={16} color="#fff" />}
              style={styles.orderButton}
            />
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
          <Text style={styles.headerTitle}>📋 My Orders</Text>
          <Text style={styles.headerSubtitle}>Track your egg deliveries</Text>
        </LinearGradient>
      </Animated.View>
      
      {orders.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(300)} style={styles.emptyState}>
          <Clock size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No orders yet</Text>
          <Text style={styles.emptyStateSubtext}>Your orders will appear here</Text>
        </Animated.View>
      ) : (
        orders.map((order, index) => {
          const stock = stocks.find(s => s.id === order.eggStockId);
          return (
            <AnimatedCard key={order.id} style={styles.orderCard} delay={index * 100}>
              <LinearGradient
                colors={['#FFFFFF', '#F8FAFC']}
                style={styles.cardGradient}
              >
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderTitle}>Order #{order.id.slice(-8)}</Text>
                  <Text style={styles.orderDate}>
                    {new Date(order.orderDate).toLocaleDateString()}
                  </Text>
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
              
              {order.status === 'Delivered' && (
                <AnimatedButton
                  title="Confirm Received"
                  onPress={() => confirmDelivery(order.id)}
                  icon={<CheckCircle2 size={16} color="#fff" />}
                  variant="success"
                  style={styles.confirmButton}
                />
              )}
              
              {order.status === 'Confirmed' && order.paymentStatus === 'Received' && (
                <Animated.View entering={FadeInRight} style={styles.completedBadge}>
                  <CheckCircle2 size={16} color="#22C55E" />
                  <Text style={styles.completedText}>Order Complete</Text>
                </Animated.View>
              )}
              
              {order.status === 'Pending' && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => cancelOrder(order.id)}
                >
                  <X size={16} color="#EF4444" />
                  <Text style={styles.cancelButtonText}>Cancel Order</Text>
                </TouchableOpacity>
              )}
              </LinearGradient>
            </AnimatedCard>
          );
        })
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with user info and logout */}
      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.homeButton} onPress={() => router.push('/landing')}>
          <Home size={20} color="#22C55E" />
        </TouchableOpacity>
        <View style={styles.userInfo}>
          <User size={20} color="#22C55E" />
          <Text style={styles.userInfoText}>{user?.name || 'Customer'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'browse' && styles.activeTab]}
          onPress={() => setActiveTab('browse')}
        >
          <Text style={[styles.tabText, activeTab === 'browse' && styles.activeTabText]}>
            Browse
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'orders' && styles.activeTab]}
          onPress={() => setActiveTab('orders')}
        >
          <Text style={[styles.tabText, activeTab === 'orders' && styles.activeTabText]}>
            My Orders ({orders.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {activeTab === 'browse' ? renderBrowseTab() : renderOrdersTab()}
      </ScrollView>

      {/* Order Modal */}
      <Modal
        visible={showOrderModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowOrderModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Place Order</Text>
            <TouchableOpacity onPress={handlePlaceOrder}>
              <Text style={styles.saveText}>Order</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {selectedStock && (
              <View style={styles.selectedStockCard}>
                <Text style={styles.selectedStockType}>{selectedStock.eggType} Eggs</Text>
                <Text style={styles.selectedStockPrice}>M{selectedStock.pricePerTray}/tray</Text>
                <Text style={styles.selectedStockFarmer}>From: {selectedStock.farmerName}</Text>
                <Text style={styles.selectedStockAvailable}>
                  {selectedStock.traysAvailable} trays available
                </Text>
              </View>
            )}

            <View style={styles.formGroup}>
              <Text style={styles.label}>Your Name *</Text>
              <TextInput
                style={styles.input}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Your full name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Phone Number *</Text>
              <TextInput
                style={styles.input}
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="+266 6394 6633"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Quantity (trays) *</Text>
              <TextInput
                style={styles.input}
                value={quantity}
                onChangeText={setQuantity}
                placeholder="1"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Delivery Address *</Text>
              <View style={styles.addressInputGroup}>
                <TextInput
                  style={[styles.input, styles.addressInput]}
                  value={deliveryAddress}
                  onChangeText={setDeliveryAddress}
                  placeholder="Enter your delivery address"
                  multiline
                />
                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={getCurrentLocation}
                >
                  <MapPin size={20} color="#22C55E" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Payment Method</Text>
              <View style={styles.paymentButtons}>
                {(['Cash', 'EFT'] as const).map((method) => (
                  <TouchableOpacity
                    key={method}
                    style={[
                      styles.paymentButton,
                      paymentMethod === method && styles.activePaymentButton
                    ]}
                    onPress={() => {
                      setPaymentMethod(method);
                      setShowEFTForm(method === 'EFT');
                    }}
                  >
                    <Text style={[
                      styles.paymentButtonText,
                      paymentMethod === method && styles.activePaymentButtonText
                    ]}>
                      {method === 'Cash' ? '💰 Cash on Delivery' : '🏦 EFT Payment'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              {paymentMethod === 'Cash' && (
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentInfoText}>
                    💡 You will pay the farmer directly when your eggs are delivered
                  </Text>
                </View>
              )}
            </View>

            {showEFTForm && (
              <Animated.View entering={FadeInDown.delay(100)} style={styles.eftFormContainer}>
                <Text style={styles.eftFormTitle}>🏦 EFT Payment Details</Text>
                <Text style={styles.eftFormSubtitle}>
                  Please transfer the amount and provide the details below
                </Text>
                
                <View style={styles.farmerBankDetails}>
                  <Text style={styles.bankDetailsTitle}>Transfer to:</Text>
                  <Text style={styles.bankDetailsText}>Bank: FNB</Text>
                  <Text style={styles.bankDetailsText}>Account: 1234567890</Text>
                  <Text style={styles.bankDetailsText}>Name: {selectedStock?.farmerName}</Text>
                  <Text style={styles.bankDetailsAmount}>
                    Amount: M{selectedStock && quantity ? (parseInt(quantity) * selectedStock.pricePerTray).toFixed(2) : '0.00'}
                  </Text>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Your Bank Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={bankName}
                    onChangeText={setBankName}
                    placeholder="e.g. Standard Bank"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Your Account Number *</Text>
                  <TextInput
                    style={styles.input}
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    placeholder="Your account number"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Account Holder Name *</Text>
                  <TextInput
                    style={styles.input}
                    value={accountHolder}
                    onChangeText={setAccountHolder}
                    placeholder="Name on your bank account"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Transfer Reference Number *</Text>
                  <TextInput
                    style={styles.input}
                    value={referenceNumber}
                    onChangeText={setReferenceNumber}
                    placeholder="Reference number from your transfer"
                  />
                </View>

                <View style={styles.eftWarning}>
                  <Text style={styles.eftWarningText}>
                    ⚠️ Please ensure you have completed the EFT transfer before placing your order
                  </Text>
                </View>
              </Animated.View>
            )}

            <View style={styles.formGroup}>
              <Text style={styles.label}>Special Instructions (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Any special delivery instructions..."
                multiline
                numberOfLines={3}
              />
            </View>

            {selectedStock && quantity && (
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalAmount}>
                  M{(parseInt(quantity) * selectedStock.pricePerTray).toFixed(2)}
                </Text>
              </View>
            )}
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
  browseHeader: {
    marginBottom: 24,
  },
  ordersHeader: {
    marginBottom: 24,
  },
  headerGradient: {
    padding: 20,
    borderRadius: 16,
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
    color: '#3B82F6',
    fontWeight: '500',
    marginTop: 4,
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
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  stockQuantity: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  quantityLabel: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '500',
  },
  stockDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  orderButton: {
    width: '100%',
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
  orderTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  orderDetailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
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
  confirmButton: {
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
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 12,
  },
  cancelButtonText: {
    fontSize: 14,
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
  selectedStockCard: {
    backgroundColor: '#F0FDF4', 
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#BBF7D0',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedStockType: {
    fontSize: 20,
    fontWeight: '800',
    color: '#15803D',
    marginBottom: 4,
  },
  selectedStockPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#22C55E',
    marginBottom: 4,
  },
  selectedStockFarmer: {
    fontSize: 14,
    color: '#16A34A',
    marginBottom: 4,
  },
  selectedStockAvailable: {
    fontSize: 14,
    color: '#16A34A',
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
  addressInputGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  addressInput: {
    flex: 1,
    height: 60,
    textAlignVertical: 'top',
  },
  locationButton: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#22C55E',
    backgroundColor: '#F0FDF4',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  paymentButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  activePaymentButton: {
    backgroundColor: '#F0FDF4',
    borderColor: '#22C55E',
  },
  paymentButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  activePaymentButtonText: {
    color: '#22C55E',
  },
  paymentInfo: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  paymentInfoText: {
    fontSize: 14,
    color: '#15803D',
    fontWeight: '500',
    textAlign: 'center',
  },
  eftFormContainer: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  eftFormTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E40AF',
    marginBottom: 4,
  },
  eftFormSubtitle: {
    fontSize: 14,
    color: '#3B82F6',
    marginBottom: 16,
  },
  farmerBankDetails: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bankDetailsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  bankDetailsText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  bankDetailsAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#DC2626',
    marginTop: 8,
  },
  eftWarning: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  eftWarningText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '500',
    textAlign: 'center',
  },
  totalCard: {
    backgroundColor: '#F0FDF4', 
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  totalLabel: {
    fontSize: 16,
    color: '#16A34A',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#15803D',
  },
});