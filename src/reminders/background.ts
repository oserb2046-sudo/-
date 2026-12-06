/**
 * משימת רקע יומית שמגלגלת את חלון התזכורות גם אם האפליקציה לא נפתחת.
 * חייבת להיות מוגדרת ברמת המודול (נטען מ־_layout), לפני שהאפליקציה מתחילה.
 * המערכת מחליטה מתי להריץ בפועל; לכן יש גם חלון של 10 ימים וגם תזמון מחדש בכל פתיחה.
 */
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { syncFromStorage } from './sync';

export const BACKGROUND_TASK = 'reminders-reschedule';

TaskManager.defineTask(BACKGROUND_TASK, async () => {
  try {
    await syncFromStorage();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundTask(): Promise<void> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK)) return;
    await BackgroundTask.registerTaskAsync(BACKGROUND_TASK, { minimumInterval: 6 * 60 });
  } catch {
    // למשל ב־Expo Go, שבו אין משימות רקע — התזמון בפתיחה עדיין עובד
  }
}
