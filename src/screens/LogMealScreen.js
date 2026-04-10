import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { insertMeal } from '../database/db';

import { useStore } from '../store/useStore';

const InputField = ({ label, value, onChangeText, placeholder, keyboardType = 'default' }) => (
  <View className="mb-6">
    <Text className="text-text-secondary text-sm font-semibold mb-2 ml-1">{label}</Text>
    <TextInput
      className="bg-card border border-card-border rounded-2xl px-4 py-4 text-text-primary text-base"
      placeholder={placeholder}
      placeholderTextColor="#94A3B8"
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
    />
  </View>
);

export default function LogMealScreen({ navigation }) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const userPhone = useStore(state => state.userPhone);

  const insets = useSafeAreaInsets();

  const handleSave = async () => {
    if (!name || !calories || !userPhone) return;

    try {
      await insertMeal(
        userPhone,
        name,
        parseInt(calories) || 0,
        parseFloat(protein) || 0,
        parseFloat(carbs) || 0,
        parseFloat(fat) || 0
      );
      navigation.goBack();
    } catch (error) {
      console.log('Error saving meal:', error);
    }
  };


  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}>

        <Text className="text-3xl font-bold text-text-primary mb-8 ml-1 mt-10">Log Daily Meal</Text>

        <InputField
          label="Meal Name"
          placeholder="e.g., Grilled Chicken Salad"
          value={name}
          onChangeText={setName}
        />

        <InputField
          label="Calories (kcal)"
          placeholder="0"
          value={calories}
          onChangeText={setCalories}
          keyboardType="numeric"
        />

        <View className="flex-row justify-between gap-3">
          <View className="flex-1">
            <InputField
              label="Protein (g)"
              placeholder="0"
              value={protein}
              onChangeText={setProtein}
              keyboardType="numeric"
            />
          </View>
          <View className="flex-1">
            <InputField
              label="Carbs (g)"
              placeholder="0"
              value={carbs}
              onChangeText={setCarbs}
              keyboardType="numeric"
            />
          </View>
          <View className="flex-1">
            <InputField
              label="Fat (g)"
              placeholder="0"
              value={fat}
              onChangeText={setFat}
              keyboardType="numeric"
            />
          </View>
        </View>

        <TouchableOpacity
          className={`bg-accent rounded-2xl py-4 items-center justify-center mt-4 ${(!name || !calories) ? 'opacity-50' : 'opacity-100'}`}
          onPress={handleSave}
          disabled={!name || !calories}
          activeOpacity={0.8}>
          <Text className="text-white text-lg font-bold">Save Meal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="items-center py-4 mt-2"
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}>
          <Text className="text-text-tertiary text-base font-medium">Cancel</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}
