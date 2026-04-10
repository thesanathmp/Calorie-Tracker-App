import SQLite from 'react-native-sqlite-storage';

const db = SQLite.openDatabase({ name: 'calorie.db', location: 'default' });

export const initDB = () => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // 1. Create tables if they don't exist at all
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS meals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_phone TEXT,
          name TEXT,
          calories INTEGER,
          protein REAL DEFAULT 0,
          carbs REAL DEFAULT 0,
          fat REAL DEFAULT 0,
          created_at TEXT DEFAULT (datetime('now','localtime'))
        );`
      );

      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS profile (
          phone_number TEXT PRIMARY KEY,
          name TEXT,
          age INTEGER,
          gender TEXT,
          height REAL,
          weight REAL,
          goal TEXT,
          daily_calories INTEGER,
          water_goal INTEGER DEFAULT 2000,
          water_reminder INTEGER DEFAULT 0
        );`
      );

      // 2. Perform migrations for existing tables using PRAGMA
      tx.executeSql("PRAGMA table_info(meals)", [], (_, results) => {
        let hasUserPhone = false;
        for (let i = 0; i < results.rows.length; i++) {
          if (results.rows.item(i).name === 'user_phone') hasUserPhone = true;
        }
        if (!hasUserPhone) {
          tx.executeSql("ALTER TABLE meals ADD COLUMN user_phone TEXT");
        }
      });

      tx.executeSql("PRAGMA table_info(profile)", [], (_, results) => {
        const columns = [];
        for (let i = 0; i < results.rows.length; i++) {
          columns.push(results.rows.item(i).name);
        }

        const needed = [
          { name: 'phone_number', type: 'TEXT' },
          { name: 'water_goal', type: 'INTEGER DEFAULT 2000' },
          { name: 'water_reminder', type: 'INTEGER DEFAULT 0' }
        ];

        needed.forEach(col => {
          if (!columns.includes(col.name)) {
            tx.executeSql(`ALTER TABLE profile ADD COLUMN ${col.name} ${col.type}`);
          }
        });
      });

    }, (err) => {
      console.error('DB Transaction Error:', err);
      reject(err);
    }, () => {
      console.log('DB Initialization Complete');
      resolve();
    });
  });
};



export const saveProfile = (phoneNumber, profile) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Try updating first (robust for altered tables without PK switch)
      tx.executeSql(
        `UPDATE profile SET name=?, age=?, gender=?, height=?, weight=?, goal=?, daily_calories=?, water_goal=?, water_reminder=? WHERE phone_number=?`,
        [profile.name, profile.age, profile.gender, profile.height, profile.weight, profile.goal, profile.daily_calories, profile.water_goal, profile.water_reminder, phoneNumber],
        (_, results) => {
          if (results.rowsAffected === 0) {
            // Not found, so insert new record
            tx.executeSql(
              `INSERT INTO profile (phone_number, name, age, gender, height, weight, goal, daily_calories, water_goal, water_reminder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [phoneNumber, profile.name, profile.age, profile.gender, profile.height, profile.weight, profile.goal, profile.daily_calories, profile.water_goal, profile.water_reminder],
              (_, result) => resolve(result),
              (_, error) => reject(error),
            );
          } else {
            resolve(results);
          }
        },
        (_, error) => {
          // If update fails (e.g. column missing), try a plain insert
          tx.executeSql(
            `INSERT INTO profile (phone_number, name, age, gender, height, weight, goal, daily_calories, water_goal, water_reminder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [phoneNumber, profile.name, profile.age, profile.gender, profile.height, profile.weight, profile.goal, profile.daily_calories, profile.water_goal, profile.water_reminder],
            (_, result) => resolve(result),
            (_, error2) => reject(error2),
          );
        },
      );
    });
  });
};


export const getProfile = (phoneNumber) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM profile WHERE phone_number = ?`,
        [phoneNumber],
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

export const insertMeal = (phoneNumber, name, calories, protein = 0, carbs = 0, fat = 0) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO meals (user_phone, name, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?)',
        [phoneNumber, name, calories, protein, carbs, fat],
        (_, result) => resolve(result),
        (_, error) => reject(error),
      );
    });
  });
};

export const getMealsForToday = (phoneNumber) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT * FROM meals WHERE user_phone = ? AND date(created_at) = date('now','localtime') ORDER BY created_at DESC`,
        [phoneNumber],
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

export const getDailyTotals = (phoneNumber) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT
          COALESCE(SUM(calories), 0) as totalCalories,
          COALESCE(SUM(protein), 0) as totalProtein,
          COALESCE(SUM(carbs), 0) as totalCarbs,
          COALESCE(SUM(fat), 0) as totalFat
        FROM meals
        WHERE user_phone = ? AND date(created_at) = date('now','localtime')`,
        [phoneNumber],
        (_, results) => resolve(results.rows.item(0)),
        (_, error) => reject(error),
      );
    });
  });
};

export const getDailyCaloriesHistory = (phoneNumber) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        `SELECT
          date(created_at) as day,
          SUM(calories) as total_calories
        FROM meals
        WHERE user_phone = ?
        GROUP BY day
        ORDER BY day DESC
        LIMIT 30`,
        [phoneNumber],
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

