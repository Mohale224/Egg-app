import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = 'auth_token';
const USER_DATA_KEY = 'user_data';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'farmer' | 'customer';
  phone?: string;
  farmName?: string;
}

export const AuthService = {
  async login(email: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> {
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock authentication - in real app, this would be an API call
      if (email && password.length >= 6) {
        const user: User = {
          id: `user_${Date.now()}`,
          email,
          name: email.split('@')[0],
          role: email.includes('farmer') ? 'farmer' : 'customer',
          phone: '+27 82 123 4567',
          farmName: email.includes('farmer') ? 'Green Valley Farm' : undefined,
        };
        
        await AsyncStorage.setItem(AUTH_TOKEN_KEY, 'mock_token_' + Date.now());
        await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(user));
        
        return { success: true, user };
      } else {
        return { success: false, error: 'Invalid email or password' };
      }
    } catch (error) {
      return { success: false, error: 'Login failed. Please try again.' };
    }
  },

  async signup(email: string, password: string, name: string, role: 'farmer' | 'customer', phone?: string, farmName?: string): Promise<{ success: boolean; user?: User; error?: string }> {
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (email && password.length >= 6 && name) {
        const user: User = {
          id: `user_${Date.now()}`,
          email,
          name,
          role,
          phone,
          farmName: role === 'farmer' ? farmName : undefined,
        };
        
        await AsyncStorage.setItem(AUTH_TOKEN_KEY, 'mock_token_' + Date.now());
        await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(user));
        
        return { success: true, user };
      } else {
        return { success: false, error: 'Please fill in all required fields' };
      }
    } catch (error) {
      return { success: false, error: 'Signup failed. Please try again.' };
    }
  },

  async logout(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, USER_DATA_KEY]);
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      const userData = await AsyncStorage.getItem(USER_DATA_KEY);
      
      if (token && userData) {
        return JSON.parse(userData);
      }
      return null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },

  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
      return !!token;
    } catch (error) {
      return false;
    }
  }
};