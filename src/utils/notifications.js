import notifee, { TriggerType, RepeatFrequency } from '@notifee/react-native';

export const requestNotificationPermission = async () => {
  await notifee.requestPermission();
};

export const scheduleWaterReminders = async () => {
  // Cancel existing reminders before rescheduling
  await cancelWaterReminders();

  const reminderTimes = [
    { hour: 9, minute: 0 },
    { hour: 12, minute: 0 },
    { hour: 15, minute: 0 },
    { hour: 18, minute: 0 },
    { hour: 21, minute: 0 },
  ];

  for (let i = 0; i < reminderTimes.length; i++) {
    const { hour, minute } = reminderTimes[i];
    
    // Create a trigger for each time
    const date = new Date(Date.now());
    date.setHours(hour);
    date.setMinutes(minute);
    date.setSeconds(0);

    // If time has already passed today, schedule for tomorrow
    if (date.getTime() <= Date.now()) {
      date.setDate(date.getDate() + 1);
    }

    const trigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: date.getTime(),
      repeatFrequency: RepeatFrequency.DAILY,
    };

    const channelId = await notifee.createChannel({
      id: 'water-reminder',
      name: 'Water Intake Reminder',
    });

    await notifee.createTriggerNotification(
      {
        id: `water-reminder-${i}`,
        title: '💧 Time to Hydrate!',
        body: 'Keep your momentum going! Take a moment to drink some water.',
        android: {
          channelId,
          pressAction: {
            id: 'default',
          },
        },
      },
      trigger,
    );
  }
};

export const cancelWaterReminders = async () => {
  const notifications = await notifee.getTriggerNotificationIds();
  const waterReminders = notifications.filter(id => id.startsWith('water-reminder-'));
  for (const id of waterReminders) {
    await notifee.cancelNotification(id);
  }
};
