import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/useStore';
import { saveProfile, getProfile } from '../database/db';
import { requestNotificationPermission, scheduleWaterReminders, cancelWaterReminders } from '../utils/notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LabelConfig = ({ label }) => (
  <Text className="text-text-secondary text-sm font-semibold mb-2 ml-1">{label}</Text>
);

const InputField = ({ label, value, onChangeText, placeholder, keyboardType = 'default', unit }) => (
  <View className="mb-5">
    <LabelConfig label={label} />
    <View className="flex-row items-center bg-card border border-card-border rounded-2xl px-4 py-3.5">
      <TextInput
        className="flex-1 text-text-primary text-base font-semibold"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
      />
      {unit && <Text className="text-text-tertiary text-sm font-medium ml-2">{unit}</Text>}
    </View>
  </View>
);

const SelectionChip = ({ label, isSelected, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    className={`flex-1 flex-row items-center justify-center py-3.5 px-2 rounded-2xl border ${isSelected ? 'bg-accent border-accent' : 'bg-card border-card-border'
      }`}
    activeOpacity={0.7}>
    <Text className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-text-secondary'}`}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { userPhone, setUserPhone, profile, setProfile, setProfileCompletion, logoutReset } = useStore();

  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: 'Male',
    height: '',
    weight: '',
    goal: 'Maintain Weight',
    daily_calories: '2000',
    water_goal: '2000',
    water_reminder: false,
  });

  useEffect(() => {
    const loadProfile = async () => {
      if (!userPhone) return;
      try {
        const storedProfile = await getProfile(userPhone);
        if (storedProfile) {
          const profileData = {
            name: storedProfile.name || '',
            age: storedProfile.age?.toString() || '',
            gender: storedProfile.gender || 'Male',
            height: storedProfile.height?.toString() || '',
            weight: storedProfile.weight?.toString() || '',
            goal: storedProfile.goal || 'Maintain Weight',
            daily_calories: storedProfile.daily_calories?.toString() || '2000',
            water_goal: (storedProfile.water_goal || 2000).toString(),
            water_reminder: !!storedProfile.water_reminder,
          };
          setForm(profileData);
          setProfile(profileData);
        } else if (profile.name) {
          setForm({
            ...profile,
            age: (profile.age ?? '').toString(),
            height: (profile.height ?? '').toString(),
            weight: (profile.weight ?? '').toString(),
            daily_calories: (profile.daily_calories ?? 2000).toString(),
            water_goal: (profile.water_goal ?? 2000).toString(),
            water_reminder: !!profile.water_reminder,
          });
        }

      } catch (error) {
        console.error('Error loading profile:', error);
        const msg = error?.message || (typeof error === 'string' ? error : 'Unknown error');
        Alert.alert('Load Error', `Failed to load profile details: ${msg}`);
      }
    };


    loadProfile();
  }, [userPhone]);

  const handleSave = async () => {
    const { name, age, gender, height, weight, goal, daily_calories, water_goal, water_reminder } = form;

    if (!userPhone) {
      Alert.alert('Error', 'User not logged in.');
      navigation.replace('Login');
      return;
    }

    if (!name || !age || !height || !weight || !daily_calories || !water_goal) {
      Alert.alert('Missing Info', 'Please fill in all the required fields.');
      return;
    }

    const profileData = {
      name,
      age: parseInt(age) || 0,
      gender,
      height: parseFloat(height) || 0,
      weight: parseFloat(weight) || 0,
      goal,
      daily_calories: parseInt(daily_calories) || 2000,
      water_goal: parseInt(water_goal) || 2000,
      water_reminder: water_reminder ? 1 : 0,
    };


    try {
      await saveProfile(userPhone, profileData);
      setProfile(profileData);
      setProfileCompletion(100);

      // --- Handle Reminders ---
      if (water_reminder) {
        await requestNotificationPermission();
        await scheduleWaterReminders();
      } else {
        await cancelWaterReminders();
      }

      Alert.alert('Success ✨', 'Your profile details and reminders have been updated.');
      navigation.goBack();
    } catch (error) {
      console.error('Error saving profile:', error);
      const msg = error?.message || (typeof error === 'string' ? error : 'Unknown error');
      Alert.alert('Error', `Failed to save profile: ${msg}`);
    }
  };





  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('userPhone');
      await AsyncStorage.removeItem('loginTimestamp');
      logoutReset();
      setUserPhone(null);
    } catch (error) {

      console.error('Logout error:', error);
    }
  };





  const updateForm = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}>

        <Text className="text-3xl font-bold text-text-primary mb-8 ml-1 mt-10">Profile Setup</Text>

        <View className="bg-card rounded-3xl p-6 mb-6 border border-card-border">
          <Text className="text-lg font-bold text-text-primary mb-5">Personal Details</Text>

          <InputField
            label="Full Name"
            placeholder="John Doe"
            value={form.name}
            onChangeText={(v) => updateForm('name', v)}
          />

          <View className="flex-row gap-4 mb-5">
            <View className="flex-1">
              <InputField
                label="Age"
                placeholder="25"
                value={form.age}
                onChangeText={(v) => updateForm('age', v)}
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1">
              <LabelConfig label="Gender" />
              <View className="flex-row gap-2 mt-3">
                {['Male', 'Female'].map((g) => (
                  <SelectionChip
                    key={g}
                    label={g}
                    isSelected={form.gender === g}
                    onPress={() => updateForm('gender', g)}
                  />
                ))}
              </View>
            </View>
          </View>

          <View className="flex-row gap-4">
            <View className="flex-1">
              <InputField
                label="Height"
                placeholder="175"
                value={form.height}
                onChangeText={(v) => updateForm('height', v)}
                keyboardType="numeric"
                unit="cm"
              />
            </View>
            <View className="flex-1">
              <InputField
                label="Weight"
                placeholder="70"
                value={form.weight}
                onChangeText={(v) => updateForm('weight', v)}
                keyboardType="numeric"
                unit="kg"
              />
            </View>
          </View>
        </View>

        <View className="bg-card rounded-3xl p-6 mb-8 border border-card-border">
          <Text className="text-lg font-bold text-text-primary mb-5">Nutritional Goals</Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {['Lose Weight', 'Maintain Weight', 'Gain Muscle'].map((g) => (
              <TouchableOpacity
                key={g}
                onPress={() => updateForm('goal', g)}
                className={`flex-1 min-w-[120px] py-3.5 px-2 rounded-2xl border items-center ${form.goal === g ? 'bg-accent border-accent' : 'bg-bg border-card-border'
                  }`}
                activeOpacity={0.7}>
                <Text className={`text-xs font-bold ${form.goal === g ? 'text-white' : 'text-text-secondary'}`}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <InputField
            label="Daily Calorie Target"
            placeholder="2000"
            value={form.daily_calories}
            onChangeText={(v) => updateForm('daily_calories', v)}
            keyboardType="numeric"
            unit="kcal"
          />
        </View>

        {/* Water Intake Section */}
        <View className="bg-card rounded-3xl p-6 mb-8 border border-card-border">
          <Text className="text-lg font-bold text-text-primary mb-5">Water & Reminders</Text>
          
          <InputField
            label="Daily Water Goal"
            placeholder="2000"
            value={form.water_goal}
            onChangeText={(v) => updateForm('water_goal', v)}
            keyboardType="numeric"
            unit="ml"
          />

          <View className="flex-row justify-between items-center mt-2 py-4 border-t border-card-border border-dashed">
            <View>
              <Text className="text-[17px] font-bold text-text-primary">Water Reminders</Text>
              <Text className="text-xs text-text-tertiary mt-1">Get daily push notifications</Text>
            </View>
            <TouchableOpacity
              onPress={() => updateForm('water_reminder', !form.water_reminder)}
              className={`w-14 h-8 rounded-full items-center justify-center ${form.water_reminder ? 'bg-accent' : 'bg-ring-bg'}`}
              activeOpacity={0.8}>
              <View 
                className={`w-6 h-6 rounded-full bg-white shadow-sm ${form.water_reminder ? 'ml-6' : '-ml-6'}`} 
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          className="bg-accent rounded-2xl py-4 items-center justify-center mb-4 shadow-lg shadow-accent/30"
          onPress={handleSave}
          activeOpacity={0.8}>
          <Text className="text-white text-lg font-bold">Save Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-red-500/10 border border-red-500/20 rounded-2xl py-4 items-center justify-center mb-4"
          onPress={handleLogout}
          activeOpacity={0.8}>
          <Text className="text-red-500 text-lg font-bold">Log Out</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="py-4 items-center justify-center"
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}>
          <Text className="text-text-tertiary text-base font-medium">Cancel and Back</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}
