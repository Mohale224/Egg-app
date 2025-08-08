import React from 'react';
import { Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface StatusBadgeProps {
  status: string;
  animated?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, animated = true }) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  React.useEffect(() => {
    if (animated) {
      scale.value = withSpring(1.1, { damping: 15, stiffness: 200 });
      opacity.value = withSequence(
        withTiming(0.7, { duration: 500 }),
        withTiming(1, { duration: 500 })
      );
    }
  }, [status, animated]);

  const getStatusColors = () => {
    switch (status) {
      case 'Pending':
        return ['#F59E0B', '#D97706'];
      case 'In Transit':
        return ['#3B82F6', '#1D4ED8'];
      case 'Delivered':
        return ['#10B981', '#059669'];
      case 'Confirmed':
        return ['#22C55E', '#16A34A'];
      default:
        return ['#6B7280', '#4B5563'];
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animatedStyle}>
      <LinearGradient
        colors={getStatusColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderRadius: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <Text
          style={{
            color: '#fff',
            fontSize: 12,
            fontWeight: '700',
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}
        >
          {status}
        </Text>
      </LinearGradient>
    </Animated.View>
  );
};