/**
 * נקודת הכניסה של האפליקציה. זהה ל־'expo-router/entry', ועוד עטיפה במסך שגיאה:
 * במקום שהאפליקציה תיסגר מיד בלי הסבר, השגיאה עצמה מוצגת על המסך.
 */
import '@expo/metro-runtime';
import React from 'react';
// @ts-ignore — קובץ פנימי של expo-router, אותו קובץ ש־expo-router/entry משתמש בו
import { App as RouterApp } from 'expo-router/build/qualified-entry';
// @ts-ignore
import { renderRootComponent } from 'expo-router/build/renderRootComponent';
import { CrashBoundary, installGlobalErrorHandler } from './src/ui/CrashScreen';

installGlobalErrorHandler();

function App() {
  return (
    <CrashBoundary>
      <RouterApp />
    </CrashBoundary>
  );
}

renderRootComponent(App);
