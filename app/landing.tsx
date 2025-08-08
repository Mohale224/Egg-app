import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { Tractor, ShoppingCart, MapPin, CreditCard, CircleCheck as CheckCircle, Users } from 'lucide-react-native';
import { AnimatedButton } from '@/components/AnimatedButton';

const { width, height } = Dimensions.get('window');

export default function LandingScreen() {
  const heroScale = useSharedValue(0);
  const featuresOpacity = useSharedValue(0);

  React.useEffect(() => {
    heroScale.value = withSpring(1, { damping: 15, stiffness: 150 });
    setTimeout(() => {
      featuresOpacity.value = withTiming(1, { duration: 800 });
    }, 500);
  }, []);

  const heroAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heroScale.value }],
  }));

  const featuresAnimatedStyle = useAnimatedStyle(() => ({
    opacity: featuresOpacity.value,
  }));

  const features = [
    {
      icon: <Tractor size={32} color="#22C55E" />,
      title: 'For Farmers',
      description: 'Sell your fresh eggs directly to customers with easy inventory management',
    },
    {
      icon: <ShoppingCart size={32} color="#3B82F6" />,
      title: 'For Customers',
      description: 'Order farm-fresh eggs and get them delivered right to your doorstep',
    },
    {
      icon: <MapPin size={32} color="#F59E0B" />,
      title: 'GPS Delivery',
      description: 'Real-time location tracking and accurate delivery to your address',
    },
    {
      icon: <CreditCard size={32} color="#8B5CF6" />,
      title: 'Flexible Payment',
      description: 'Pay with cash, MPESA, or EFT - whatever works best for you',
    },
  ];

  const stats = [
    { number: '500+', label: 'Happy Customers' },
    { number: '50+', label: 'Local Farmers' },
    { number: '10k+', label: 'Eggs Delivered' },
    { number: '4.9★', label: 'App Rating' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <LinearGradient
          colors={['#F0FDF4', '#DCFCE7', '#BBF7D0']}
          style={styles.heroSection}
        >
          <Animated.View style={[styles.heroContent, heroAnimatedStyle]}>
            <Animated.View entering={FadeInUp.delay(200)}>
              <Text style={styles.heroEmoji}>🥚🚚</Text>
            </Animated.View>
            <Animated.View entering={FadeInUp.delay(400)}>
              <Text style={styles.heroTitle}>FreshEggs</Text>
              <Text style={styles.heroSubtitle}>Farm to Door Delivery</Text>
            </Animated.View>
            <Animated.View entering={FadeInUp.delay(600)}>
              <Text style={styles.heroDescription}>
                Connect local farmers with customers for the freshest eggs delivered straight to your door
              </Text>
            </Animated.View>
          </Animated.View>
        </LinearGradient>

        {/* Stats Section */}
        <Animated.View style={[styles.statsSection, featuresAnimatedStyle]}>
          <LinearGradient
            colors={['#FFFFFF', '#F8FAFC']}
            style={styles.statsContainer}
          >
            {stats.map((stat, index) => (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 100)}
                style={styles.statItem}
              >
                <Text style={styles.statNumber}>{stat.number}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </Animated.View>
            ))}
          </LinearGradient>
        </Animated.View>

        {/* Features Section */}
        <View style={styles.featuresSection}>
          <Animated.View entering={FadeInDown.delay(200)}>
            <Text style={styles.sectionTitle}>Why Choose FreshEggs?</Text>
          </Animated.View>
          
          {features.map((feature, index) => (
            <Animated.View
              key={index}
              entering={FadeInDown.delay(300 + index * 100)}
              style={styles.featureCard}
            >
              <LinearGradient
                colors={['#FFFFFF', '#F8FAFC']}
                style={styles.featureCardGradient}
              >
                <View style={styles.featureIcon}>
                  {feature.icon}
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          ))}
        </View>

        {/* How It Works Section */}
        <View style={styles.howItWorksSection}>
          <Animated.View entering={FadeInDown.delay(800)}>
            <Text style={styles.sectionTitle}>How It Works</Text>
          </Animated.View>
          
          <Animated.View entering={FadeInDown.delay(900)} style={styles.stepsContainer}>
            <LinearGradient
              colors={['#EFF6FF', '#DBEAFE']}
              style={styles.stepCard}
            >
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={styles.stepTitle}>Browse Fresh Eggs</Text>
              <Text style={styles.stepDescription}>
                Discover local farmers and their available egg stock
              </Text>
            </LinearGradient>

            <LinearGradient
              colors={['#F0FDF4', '#DCFCE7']}
              style={styles.stepCard}
            >
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepTitle}>Place Your Order</Text>
              <Text style={styles.stepDescription}>
                Select quantity, add delivery address, and choose payment method
              </Text>
            </LinearGradient>

            <LinearGradient
              colors={['#FEF3C7', '#FDE68A']}
              style={styles.stepCard}
            >
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepTitle}>Get Fresh Delivery</Text>
              <Text style={styles.stepDescription}>
                Track your order and receive farm-fresh eggs at your doorstep
              </Text>
            </LinearGradient>
          </Animated.View>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaSection}>
          <LinearGradient
            colors={['#F0FDF4', '#DCFCE7']}
            style={styles.ctaContainer}
          >
            <Animated.View entering={FadeInDown.delay(1000)}>
              <Text style={styles.ctaTitle}>Ready to Get Started?</Text>
              <Text style={styles.ctaDescription}>
                Join thousands of satisfied customers and farmers
              </Text>
            </Animated.View>
            
            <Animated.View entering={FadeInDown.delay(1100)} style={styles.ctaButtons}>
              <AnimatedButton
                title="Sign Up"
                onPress={() => router.push('/signup')}
                style={styles.primaryButton}
              />
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => router.push('/login')}
              >
                <Text style={styles.secondaryButtonText}>Already have an account? Sign In</Text>
              </TouchableOpacity>
            </Animated.View>
          </LinearGradient>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingVertical: 60,
    alignItems: 'center',
    minHeight: height * 0.5,
    justifyContent: 'center',
  },
  heroContent: {
    alignItems: 'center',
  },
  heroEmoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 48,
    fontWeight: '800',
    color: '#15803D',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -2,
  },
  heroSubtitle: {
    fontSize: 20,
    color: '#16A34A',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 24,
  },
  heroDescription: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    maxWidth: 320,
  },
  statsSection: {
    paddingHorizontal: 20,
    marginTop: -30,
    marginBottom: 40,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#22C55E',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  featuresSection: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 32,
  },
  featureCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  featureCardGradient: {
    flexDirection: 'row',
    padding: 20,
    alignItems: 'center',
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  howItWorksSection: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  stepsContainer: {
    gap: 16,
  },
  stepCard: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepNumberText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  ctaSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  ctaContainer: {
    padding: 32,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  ctaDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  ctaButtons: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    color: '#22C55E',
    fontWeight: '600',
  },
});