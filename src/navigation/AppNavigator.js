import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from '../store/useStore';
import HomeScreen from '../screens/HomeScreen';
import LogMealScreen from '../screens/LogMealScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LoginScreen from '../screens/LoginScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { userPhone, setUserPhone, logoutReset } = useStore();
  const SESSION_TIMEOUT = 30 * 24 * 60 * 60 * 1000; // 30 Days

  useEffect(() => {
    const checkUser = async () => {
      try {
        const phone = await AsyncStorage.getItem('userPhone');
        const loginTime = await AsyncStorage.getItem('loginTimestamp');
        
        if (phone && loginTime) {
          const currentTime = Date.now();
          const sessionAge = currentTime - parseInt(loginTime);
          
          if (sessionAge > SESSION_TIMEOUT) {
            // Session expired
            await AsyncStorage.multiRemove(['userPhone', 'loginTimestamp']);
            logoutReset();
            setUserPhone(null);
          } else {
            setUserPhone(phone);
          }
        }
      } catch (e) {
        console.error('Session check error:', e);
      } finally {
        setIsLoading(false);
      }
    };
    checkUser();
  }, []);


  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' }}>
        <ActivityIndicator size="large" color="#4A7DFF" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={userPhone ? "Home" : "Login"}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFFFFF' },
        animation: 'slide_from_right',
      }}>
      {!userPhone ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="LogMeal" component={LogMealScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

