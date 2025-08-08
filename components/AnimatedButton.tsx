import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface AnimatedButtonProps {
  title: string;
  onPress: () => void;
  style?: any;
  textStyle?: any;
  variant?: 'primary' | 'secondary' | 'success' | 'warning';
  icon?: React.ReactNode;
  loading?: boolean;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  title,
  onPress,
  style,
  textStyle,
  variant = 'primary',
  icon,
  loading = false,
}) => {
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  const getGradientColors = () => {
    const colorMap: Record<string, string[]> = {
      primary: ['#22C55E', '#16A34A'],
      secondary: ['#3B82F6', '#1D4ED8'],
      success: ['#10B981', '#059669'],
      warning: ['#F59E0B', '#D97706'],
    };

    return colorMap[variant] || colorMap.primary;
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` }
    ],
  }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.95, { damping: 15, stiffness: 400 }),
      withSpring(1, { damping: 15, stiffness: 400 })
    );

    if (loading) {
      rotation.value = withSequence(
        withTiming(360, { duration: 1000 }),
        withTiming(0, { duration: 0 })
      );
    }

    onPress();
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
      <Animated.View style={[animatedStyle]}>
        <LinearGradient
          colors={getGradientColors()}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 16,
              paddingHorizontal: 24,
              borderRadius: 16,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 8,
              elevation: 6,
            },
            style,
          ]}
        >
          {icon && <Animated.View style={{ marginRight: 8 }}>{icon}</Animated.View>}
          <Text
            style={[
              {
                color: '#fff',
                fontSize: 16,
                fontWeight: '700',
                letterSpacing: 0.5,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
};
