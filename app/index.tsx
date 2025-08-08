import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Redirect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { AuthService } from '@/services/authService';

const { width, height } = Dimensions.get('window');

export default function Index() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Animation values
  const eggScale = useSharedValue(0);
  const eggRotation = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    checkAuthStatus();
    startAnimations();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const authenticated = await AuthService.isAuthenticated();
      setIsAuthenticated(authenticated);
    } catch (error) {
      setIsAuthenticated(false);
    } finally {
      setTimeout(() => setIsLoading(false), 2000); // Show splash for 2 seconds
    }
  };

  const startAnimations = () => {
    // Egg animation
    eggScale.value = withSpring(1, { damping: 15, stiffness: 150 });
    eggRotation.value = withRepeat(
      withSequence(
        withTiming(10, { duration: 1000 }),
        withTiming(-10, { duration: 1000 }),
        withTiming(0, { duration: 1000 })
      ),
      -1,
      false
    );

    // Text animation
    setTimeout(() => {
      textOpacity.value = withTiming(1, { duration: 800 });
    }, 500);
  };

  const eggAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: eggScale.value },
      { rotate: `${eggRotation.value}deg` }
    ],
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#F0FDF4', '#DCFCE7', '#BBF7D0']}
        style={styles.splashContainer}
      >
        <Animated.View style={[styles.eggContainer, eggAnimatedStyle]}>
          <Text style={styles.eggEmoji}>🥚</Text>
        </Animated.View>
        <Animated.View style={textAnimatedStyle}>
          <Text style={styles.splashTitle}>FreshEggs</Text>
          <Text style={styles.splashSubtitle}>Farm to Door Delivery</Text>
        </Animated.View>
      </LinearGradient>
    );
  }

  if (isAuthenticated === null) {
    return null; // Still checking
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/farmer" />;
  }

  return <Redirect href="/landing" />;
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
  },
  eggContainer: {
    marginBottom: 40,
  },
  eggEmoji: {
    fontSize: 120,
    textAlign: 'center',
  },
  splashTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: '#15803D',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -1,
  },
  splashSubtitle: {
    fontSize: 18,
    color: '#16A34A',
    textAlign: 'center',
    fontWeight: '500',
  },
});