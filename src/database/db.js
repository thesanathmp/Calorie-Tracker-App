import SQLite from 'react-native-sqlite-storage';

const db = SQLite.openDatabase({ name: 'calorie.db', location: 'default' });

export const initDB = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS meals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT,
          calories INTEGER,
          protein REAL DEFAULT 0,
          carbs REAL DEFAULT 0,
          fat REAL DEFAULT 0,
          created_at TEXT DEFAULT (datetime('now','localtime'))
        );`,
        [],
        () => {
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS profile (
              id INTEGER PRIMARY KEY,
              name TEXT,
              age INTEGER,
              gender TEXT,
              height REAL,
              weight REAL,
              goal TEXT,
              daily_calories INTEGER,
              water_goal INTEGER DEFAULT 2000,
              water_reminder INTEGER DEFAULT 0
            );`,
            [],
            () => {
              // --- Migration: Add water_goal and water_reminder if they don't exist ---
              tx.executeSql(
                "ALTER TABLE profile ADD COLUMN water_goal INTEGER DEFAULT 2000",
                [],
                () => console.log('water_goal column added or already exists'),
                () => console.log('water_goal column already exists') // Error handler for duplicate column
              );
              tx.executeSql(
                "ALTER TABLE profile ADD COLUMN water_reminder INTEGER DEFAULT 0",
                [],
                () => resolve(), // Success on the last one
                () => resolve() // Success even if it fails (likely due to existing column)
              );
            },
            (_, error) => reject(error),
          );
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const saveProfile = (profile) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `INSERT OR REPLACE INTO profile (id, name, age, gender, height, weight, goal, daily_calories, water_goal, water_reminder)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [profile.name, profile.age, profile.gender, profile.height, profile.weight, profile.goal, profile.daily_calories, profile.water_goal, profile.water_reminder],
        (_, result) => resolve(result),
        (_, error) => reject(error),
      );
    });
  });
};

export const getProfile = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM profile WHERE id = 1`,
        [],
        (_, results) => {
          if (results.rows.length > 0) {
            resolve(results.rows.item(0));
          } else {
            resolve(null);
          }
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const insertMeal = (name, calories, protein = 0, carbs = 0, fat = 0) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO meals (name, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?)',
        [name, calories, protein, carbs, fat],
        (_, result) => resolve(result),
        (_, error) => reject(error),
      );
    });
  });
};

export const getMealsForToday = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM meals WHERE date(created_at) = date('now','localtime') ORDER BY created_at DESC`,
        [],
        (_, results) => {
          const meals = [];
          for (let i = 0; i < results.rows.length; i++) {
            meals.push(results.rows.item(i));
          }
          resolve(meals);
        },
        (_, error) => reject(error),
      );
    });
  });
};

export const getDailyTotals = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT
          COALESCE(SUM(calories), 0) as totalCalories,
          COALESCE(SUM(protein), 0) as totalProtein,
          COALESCE(SUM(carbs), 0) as totalCarbs,
          COALESCE(SUM(fat), 0) as totalFat
        FROM meals
        WHERE date(created_at) = date('now','localtime')`,
        [],
        (_, results) => resolve(results.rows.item(0)),
        (_, error) => reject(error),
      );
    });
  });
};

export const getDailyCaloriesHistory = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT
          date(created_at) as day,
          SUM(calories) as total_calories
        FROM meals
        GROUP BY day
        ORDER BY day DESC
        LIMIT 30`,
        [],
        (_, results) => {
          const history = [];
          for (let i = 0; i < results.rows.length; i++) {
            history.push(results.rows.item(i));
          }
          resolve(history);
        },
        (_, error) => reject(error),
      );
    });
  });
};
