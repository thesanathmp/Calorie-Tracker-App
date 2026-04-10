import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Animated,
  Modal,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/useStore';
import { getMealsForToday, getDailyTotals, getDailyCaloriesHistory, getProfile } from '../database/db';
import { useFocusEffect } from '@react-navigation/native';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    let hours = date.getHours();
    const mins = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${mins} ${ampm}`;
  } catch {
    return '';
  }
}

// --- Circular Progress Ring ---
function CalorieRing({ consumed, goal }) {
  const percentage = Math.min(consumed / goal, 1);
  const remaining = Math.max(goal - consumed, 0);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  return (
    <Animated.View className="items-center mb-7" style={{ opacity: fadeAnim }}>
      {/* Ring */}
      <View
        className="w-[200px] h-[200px] rounded-full border-[14px] border-ring-bg justify-center items-center mb-4"
        style={{
          shadowColor: '#4A7DFF',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.3,
          shadowRadius: 20,
          elevation: 8,
        }}>
        <View className="items-center">
          <Text className="text-[40px] font-extrabold text-text-primary tracking-tighter">
            {consumed.toLocaleString()}
          </Text>
          <Text className="text-[13px] text-text-secondary mt-0.5">
            kcal consumed
          </Text>
          <View className="bg-accent/15 rounded-xl px-3 py-1 mt-2">
            <Text className="text-accent text-xs font-semibold">
              {remaining.toLocaleString()} left
            </Text>
          </View>
        </View>
      </View>

      {/* Progress bar */}
      <View className="w-full items-center">
        <View className="w-4/5 h-1.5 bg-ring-bg rounded-full overflow-hidden">
          <View
            className="h-full bg-accent rounded-full"
            style={{ width: `${percentage * 100}%` }}
          />
        </View>
        <Text className="text-xs text-text-tertiary mt-2">
          {Math.round(percentage * 100)}% of daily goal
        </Text>
      </View>
    </Animated.View>
  );
}

// --- Macro Card ---
function MacroCard({ label, value, goal, unit, color, icon }) {
  const percentage = Math.min(value / goal, 1);

  const colorClasses = {
    protein: { text: 'text-macro-protein', bar: 'bg-macro-protein', border: 'border-t-macro-protein' },
    carbs: { text: 'text-macro-carbs', bar: 'bg-macro-carbs', border: 'border-t-macro-carbs' },
    fat: { text: 'text-macro-fat', bar: 'bg-macro-fat', border: 'border-t-macro-fat' },
  };

  const cls = colorClasses[label.toLowerCase()] || colorClasses.protein;

  return (
    <View className={`flex-1 mx-1.5 bg-card rounded-2xl p-3.5 items-center border border-card-border border-t-[3px] ${cls.border}`}>
      <Text className="text-xl mb-1.5">{icon}</Text>
      <Text className={`text-[22px] font-bold ${cls.text}`}>
        {Math.round(value)}
        <Text className="text-[13px] font-normal">{unit}</Text>
      </Text>
      <Text className="text-xs text-text-secondary mt-0.5 mb-2">{label}</Text>
      <View className="w-full h-1 bg-ring-bg rounded-full overflow-hidden">
        <View
          className={`h-full rounded-full ${cls.bar}`}
          style={{ width: `${percentage * 100}%` }}
        />
      </View>
      <Text className="text-[11px] text-text-tertiary mt-1.5">
        / {goal}{unit}
      </Text>
    </View>
  );
}

// --- Meal Item ---
function MealItem({ meal, index }) {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  const mealIcons = ['🍳', '🥗', '🍜', '🥑', '🍕', '🍎', '🥩', '🍣'];
  const icon = mealIcons[index % mealIcons.length];

  return (
    <Animated.View
      className="flex-row items-center bg-card rounded-2xl p-4 mb-2.5 border border-card-border"
      style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <View className="w-11 h-11 rounded-xl bg-accent/10 justify-center items-center mr-3.5">
        <Text className="text-[22px]">{icon}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-text-primary">{meal.name}</Text>
        <Text className="text-xs text-text-secondary mt-0.5">{formatTime(meal.created_at)}</Text>
      </View>
      <View className="items-end">
        <Text className="text-lg font-bold text-accent">{meal.calories}</Text>
        <Text className="text-[11px] text-text-secondary">kcal</Text>
      </View>
    </Animated.View>
  );
}

// --- Empty State ---
function EmptyState() {
  return (
    <View className="items-center py-10 bg-card rounded-2xl border border-dashed border-card-border">
      <Text className="text-5xl mb-3">🍽️</Text>
      <Text className="text-[17px] font-semibold text-text-primary mb-1">
        No meals logged yet
      </Text>
      <Text className="text-[13px] text-text-secondary">
        Tap the + button to log your first meal
      </Text>
    </View>
  );
}

// --- Profile Progress ---
function ProfileProgress({ percentage }) {
  return (
    <View className="mb-6 bg-card border border-card-border rounded-2xl p-4">
      <View className="flex-row justify-between items-center mb-2">
        <Text className="text-sm font-semibold text-text-secondary">Profile Progress</Text>
        <Text className="text-sm font-bold text-accent">{percentage}%</Text>
      </View>
      <View className="w-full h-1.5 bg-ring-bg rounded-full overflow-hidden">
        <View
          className="h-full bg-accent rounded-full"
          style={{ width: `${percentage}%` }}
        />
      </View>
    </View>
  );
}

// --- Main Screen ---
export default function HomeScreen({ navigation }) {
  const {
    userPhone,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    calorieGoal,
    proteinGoal,
    carbsGoal,
    fatGoal,
    todaysMeals,
    streak,
    profileCompletion,
    waterGoal,
    setDailyTotals,
    setTodaysMeals,
    setStreak,
    setProfile,
    setProfileCompletion,
    logoutReset,
  } = useStore();

  const [showPopup, setShowPopup] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!userPhone) {
      navigation.replace('Login');
      return;
    }

    if (profileCompletion === 0) {
      const timer = setTimeout(() => {
        setShowPopup(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [profileCompletion, userPhone]);


  const loadData = useCallback(async () => {
    if (!userPhone) return;

    try {
      const [meals, totals, history, profileData] = await Promise.all([
        getMealsForToday(userPhone),
        getDailyTotals(userPhone),
        getDailyCaloriesHistory(userPhone),
        getProfile(userPhone),
      ]);
      setTodaysMeals(meals);
      setDailyTotals(totals);

      if (profileData) {
        setProfile(profileData);
        setProfileCompletion(100);
      } else {
        // Essential: Clear old user data if this is a new/empty user
        logoutReset();
        setProfileCompletion(0);
      }


      // --- Calculate Streak ---
      let calculatedStreak = 0;
      const now = new Date();
      const todayDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];

      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayDate = new Date(yesterday.getTime() - yesterday.getTimezoneOffset() * 60000).toISOString().split('T')[0];

      const historyMap = history.reduce((acc, curr) => ({ ...acc, [curr.day]: curr.total_calories }), {});

      const didMeetToday = (historyMap[todayDate] || 0) >= calorieGoal;
      const didMeetYesterday = (historyMap[yesterdayDate] || 0) >= calorieGoal;

      if (didMeetToday || didMeetYesterday) {
        let checkDate = new Date(now);
        // Start from today if met, otherwise start from yesterday
        if (!didMeetToday) {
          checkDate.setDate(checkDate.getDate() - 1);
        }

        while (true) {
          const checkDateStr = new Date(checkDate.getTime() - checkDate.getTimezoneOffset() * 60000).toISOString().split('T')[0];
          if ((historyMap[checkDateStr] || 0) >= calorieGoal) {
            calculatedStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }
      setStreak(calculatedStreak);
    } catch (error) {
      console.log('Error loading data:', error);
    }
  }, [setTodaysMeals, setDailyTotals, setStreak, calorieGoal]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View className="flex-row justify-between items-center mt-4 mb-7">
          <View>
            <Text className="text-[26px] font-bold text-text-primary tracking-tight">
              {getGreeting()}
            </Text>
            <Text className="text-sm text-text-secondary mt-1">{dateStr}</Text>
          </View>
          <View className="flex-row gap-2">
            <View className="bg-card rounded-2xl px-3.5 py-2 border border-card-border flex-row items-center justify-center">
              <Svg width={14} height={14} viewBox="0 0 640 640" className="mr-1.5">
                <Path 
                  fill="#FFA100" 
                  d="M256.5 37.6C265.8 29.8 279.5 30.1 288.4 38.5C300.7 50.1 311.7 62.9 322.3 75.9C335.8 92.4 352 114.2 367.6 140.1C372.8 133.3 377.6 127.3 381.8 122.2C382.9 120.9 384 119.5 385.1 118.1C393 108.3 402.8 96 415.9 96C429.3 96 438.7 107.9 446.7 118.1C448 119.8 449.3 121.4 450.6 122.9C460.9 135.3 474.6 153.2 488.3 175.3C515.5 219.2 543.9 281.7 543.9 351.9C543.9 475.6 443.6 575.9 319.9 575.9C196.2 575.9 96 475.7 96 352C96 260.9 137.1 182 176.5 127C196.4 99.3 216.2 77.1 231.1 61.9C239.3 53.5 247.6 45.2 256.6 37.7zM321.7 480C347 480 369.4 473 390.5 459C432.6 429.6 443.9 370.8 418.6 324.6C414.1 315.6 402.6 315 396.1 322.6L370.9 351.9C364.3 359.5 352.4 359.3 346.2 351.4C328.9 329.3 297.1 289 280.9 268.4C275.5 261.5 265.7 260.4 259.4 266.5C241.1 284.3 207.9 323.3 207.9 370.8C207.9 439.4 258.5 480 321.6 480z"
                />
              </Svg>
              <Text className="text-base font-semibold text-text-primary">{streak}</Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              className="bg-card rounded-2xl p-2 border border-card-border"
              activeOpacity={0.7}>
              <View className="w-10 h-10 rounded-xl bg-accent items-center justify-center">
                <Text className="text-xl">👤</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Progress */}
        <ProfileProgress percentage={profileCompletion} />

        {/* Calorie Ring */}
        <CalorieRing consumed={totalCalories} goal={calorieGoal} />

        {/* Macro Cards */}
        <View className="flex-row -mx-1.5 mb-6">
          <MacroCard
            label="Protein"
            value={totalProtein}
            goal={proteinGoal}
            unit="g"
            color="#4ADE80"
            icon="🥩"
          />
          <MacroCard
            label="Carbs"
            value={totalCarbs}
            goal={carbsGoal}
            unit="g"
            color="#FACC15"
            icon="🌾"
          />
          <MacroCard
            label="Fat"
            value={totalFat}
            goal={fatGoal}
            unit="g"
            color="#FB923C"
            icon="🥑"
          />
        </View>

        {/* Water Card */}
        <View className="bg-card rounded-3xl p-5 mb-8 border border-card-border flex-row items-center">
          <View className="w-14 h-14 rounded-2xl bg-[#007AFF]/10 justify-center items-center mr-4">
            <Text className="text-3xl">💧</Text>
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-text-primary">Water Intake</Text>
            <View className="flex-row items-center mt-1">
              <Text className="text-sm text-text-secondary">Goal: </Text>
              <Text className="text-sm font-bold text-[#007AFF]">{waterGoal} ml</Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-xs text-text-tertiary mb-1">Daily Target</Text>
            <View className="bg-[#007AFF]/20 rounded-lg px-2 py-1">
              <Text className="text-[#007AFF] text-[10px] font-bold">REMAINING</Text>
            </View>
          </View>
        </View>

        {/* Today's Meals */}
        <View className="mb-2">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-text-primary">Today's Meals</Text>
            <Text className="text-[13px] text-text-secondary">
              {todaysMeals.length} {todaysMeals.length === 1 ? 'meal' : 'meals'}
            </Text>
          </View>
          {todaysMeals.length === 0 ? (
            <EmptyState />
          ) : (
            todaysMeals.map((meal, index) => (
              <MealItem key={meal.id} meal={meal} index={index} />
            ))
          )}
        </View>

        {/* Bottom spacer for FAB */}
        <View className="h-24" />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        className="absolute right-6"
        style={{
          bottom: insets.bottom + 24,
          shadowColor: '#4A7DFF',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 12,
          elevation: 10,
        }}
        onPress={() => navigation.navigate('LogMeal')}
        activeOpacity={0.85}>
        <View className="w-[60px] h-[60px] rounded-full bg-accent justify-center items-center">
          <Text className="text-[30px] text-white font-light -mt-0.5">+</Text>
        </View>
      </TouchableOpacity>

      {/* Welcome Popup */}
      <Modal
        visible={showPopup}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPopup(false)}>
        <View className="flex-1 justify-center items-center bg-black/60 px-6">
          <View className="bg-card border border-card-border w-full rounded-3xl p-8 items-center shadow-2xl">
            <View className="w-20 h-20 bg-accent/10 rounded-full items-center justify-center mb-6">
              <Text className="text-4xl">🚀</Text>
            </View>
            <Text className="text-2xl font-bold text-text-primary text-center mb-3">
              Complete Your Profile
            </Text>
            <Text className="text-text-secondary text-center mb-8 leading-relaxed">
              Set up your daily goals to get personalized nutrition advice and better tracking.
            </Text>

            <TouchableOpacity
              className="bg-accent w-full rounded-2xl py-4 items-center justify-center mb-3 shadow-lg shadow-accent/30"
              onPress={() => {
                setShowPopup(false);
                navigation.navigate('Profile');
              }}
              activeOpacity={0.8}>
              <Text className="text-white text-lg font-bold">OK, Let's Go</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-full py-3 items-center justify-center"
              onPress={() => setShowPopup(false)}
              activeOpacity={0.7}>
              <Text className="text-text-tertiary text-base font-medium">Will do it later</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
