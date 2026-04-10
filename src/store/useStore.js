import { create } from 'zustand';

export const useStore = create((set) => ({
  // User Authentication
  userPhone: null,
  setUserPhone: (phone) => set({ userPhone: phone }),

  // Daily totals
  totalCalories: 0,
  totalProtein: 0,
  totalCarbs: 0,
  totalFat: 0,
  calorieGoal: 2000,
  proteinGoal: 150,
  carbsGoal: 250,
  fatGoal: 65,
  waterGoal: 2000,
  waterReminderEnabled: false,

  // Meals
  todaysMeals: [],

  streak: 0,
  profileCompletion: 0,

  // Profile data
  profile: {
    name: '',
    age: '',
    gender: 'Male',
    height: '',
    weight: '',
    goal: 'Maintain Weight',
    daily_calories: 2000,
    water_goal: 2000,
    water_reminder: 0,
  },

  // Actions
  setDailyTotals: (totals) => set({
    totalCalories: totals.totalCalories,
    totalProtein: totals.totalProtein,
    totalCarbs: totals.totalCarbs,
    totalFat: totals.totalFat,
  }),
  setTodaysMeals: (meals) => set({ todaysMeals: meals }),
  setCalorieGoal: (goal) => set({ calorieGoal: goal }),
  setProteinGoal: (goal) => set({ proteinGoal: goal }),
  setCarbsGoal: (goal) => set({ carbsGoal: goal }),
  setFatGoal: (goal) => set({ fatGoal: goal }),
  setWaterGoal: (goal) => set({ waterGoal: goal }),
  setWaterReminderEnabled: (enabled) => set({ waterReminderEnabled: enabled }),
  setStreak: (s) => set({ streak: s }),
  setProfileCompletion: (p) => set({ profileCompletion: p }),
  setProfile: (p) => set((state) => ({
    profile: { ...state.profile, ...p },
    calorieGoal: p.daily_calories || state.calorieGoal,
    waterGoal: p.water_goal || state.waterGoal,
    waterReminderEnabled: p.water_reminder !== undefined ? !!p.water_reminder : state.waterReminderEnabled,
  })),

  logoutReset: () => set({
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
    waterGoal: 2000,
    waterReminderEnabled: false,
    todaysMeals: [],
    streak: 0,
    profileCompletion: 0,
    profile: {
      name: '',
      age: '',
      gender: 'Male',
      height: '',
      weight: '',
      goal: 'Maintain Weight',
      daily_calories: 2000,
      water_goal: 2000,
      water_reminder: 0,
    },
  }),
}));


