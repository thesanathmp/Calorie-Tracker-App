import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Animated,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from '../store/useStore';

export default function LoginScreen({ navigation }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const insets = useSafeAreaInsets();
  const setUserPhone = useStore(state => state.setUserPhone);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const otpInputs = useRef([]);

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleSendOtp = () => {
    if (phoneNumber.length >= 10) {
      setIsOtpSent(true);
      // Reset OTP inputs
      setOtp(['', '', '', '']);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.every(digit => digit.length === 1)) {
      try {
        // Save phone number and login timestamp for session management
        await AsyncStorage.setItem('userPhone', phoneNumber);
        await AsyncStorage.setItem('loginTimestamp', Date.now().toString());
        setUserPhone(phoneNumber);
      } catch (error) {
        console.error('Login error:', error);
      }
    }
  };



  const handleOtpChange = (value, index) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 3) {
      otpInputs.current[index + 1].focus();
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputs.current[index - 1].focus();
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-bg px-8"
        style={{ paddingTop: insets.top }}>

        <Animated.View
          className="flex-1 mb-16 justify-center"
          style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          <View className="mb-12 items-center">
            <View className="w-24 h-24 mb-6 items-center justify-center">
              <Image
                source={require('../../App logo.png')}
                className="w-full h-full rounded-3xl"
                resizeMode="contain"
              />
            </View>
            <Text className="text-3xl font-extrabold text-text-primary tracking-tight text-center">
              FitTrack
            </Text>
            <Text className="text-text-tertiary mt-2 text-center text-sm">
              Premium Nutrition Planning & Tracking
            </Text>
          </View>

          {!isOtpSent ? (
            <View>
              <Text className="text-xl font-bold text-text-primary mb-2">Welcome!</Text>
              <Text className="text-text-secondary text-sm mb-8">
                Enter your phone number to start using the app
              </Text>

              <View className="bg-card border border-card-border rounded-2xl flex-row items-center px-3 py-2 mb-6">
                <Text className="text-text-primary font-semibold mr-3">+91</Text>
                <TextInput
                  className="flex-1 text-text-primary text-base"
                  placeholder="Phone Number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </View>

              <TouchableOpacity
                className={`bg-accent rounded-2xl py-4 items-center justify-center ${phoneNumber.length < 10 ? 'opacity-50' : 'opacity-100'}`}
                disabled={phoneNumber.length < 10}
                onPress={handleSendOtp}
                activeOpacity={0.8}>
                <Text className="text-white text-lg font-bold">Get Code</Text>
              </TouchableOpacity>

              <Text className="text-text-tertiary text-xs text-center mt-6">
                By continuing, you agree to our Terms of Service and Privacy Policy.
              </Text>
            </View>
          ) : (
            <View>
              <Text className="text-xl font-bold text-text-primary mb-2">Verification Code</Text>
              <Text className="text-text-secondary text-sm mb-8">
                We've sent a 4-digit code to <Text className="text-text-primary font-semibold">+91 {phoneNumber}</Text>
              </Text>

              <View className="flex-row justify-between mb-8">
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(el) => (otpInputs.current[index] = el)}
                    className="w-16 h-16 bg-card border border-card-border rounded-2xl text-center text-2xl font-bold text-text-primary"
                    keyboardType="numeric"
                    maxLength={1}
                    value={digit}
                    onChangeText={(val) => handleOtpChange(val, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    autoFocus={index === 0}
                  />
                ))}
              </View>

              <TouchableOpacity
                className={`bg-accent rounded-2xl py-4 items-center justify-center ${otp.some(d => !d) ? 'opacity-50' : 'opacity-100'}`}
                disabled={otp.some(d => !d)}
                onPress={handleVerifyOtp}
                activeOpacity={0.8}>
                <Text className="text-white text-lg font-bold">Verify & Join</Text>
              </TouchableOpacity>

              <View className="flex-row justify-center mt-6">
                <Text className="text-text-tertiary text-sm">Didn't receive the code? </Text>
                <TouchableOpacity onPress={() => setIsOtpSent(false)}>
                  <Text className="text-accent text-sm font-bold">Resend</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

        </Animated.View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}
