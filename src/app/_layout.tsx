import React, { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Heebo_400Regular, Heebo_500Medium, Heebo_700Bold } from '@expo-google-fonts/heebo';
import { SettingsProvider, useSettings } from '../state/settings';
import { ViewDateProvider } from '../state/viewDate';
import { RemindersProvider } from '../state/reminders';
import { fonts, ThemeProvider, useTheme } from '../ui/theme';

// RTL: בבנייה עצמאית ההגדרה מגיעה מ־app.json (expo-localization, forcesRTL).
// גיבוי ל־Expo Go: נכנס לתוקף מהפתיחה הבאה של האפליקציה.
if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

// מסך הפתיחה נשאר עד שההגדרות והגופנים נטענו
SplashScreen.preventAutoHideAsync().catch(() => {});

function Themed() {
  const { settings } = useSettings();
  return (
    <ThemeProvider appearance={settings.appearance}>
      <Root />
    </ThemeProvider>
  );
}

function Root() {
  const { loaded } = useSettings();
  const { colors, scheme } = useTheme();
  const [fontsLoaded] = useFonts({ Heebo_400Regular, Heebo_500Medium, Heebo_700Bold });

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'he';
      document.title = 'לוח וזמנים';
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.body.style.backgroundColor = colors.bg;
      document.documentElement.style.colorScheme = scheme;
    }
  }, [colors, scheme]);

  const ready = loaded && fontsLoaded;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarIcon: () => null,
          tabBarIconStyle: { display: 'none' },
          tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 15 },
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'יום' }} />
        <Tabs.Screen name="week" options={{ title: 'שבוע' }} />
        <Tabs.Screen name="month" options={{ title: 'חודש' }} />
        <Tabs.Screen name="reminders" options={{ title: 'תזכורות' }} />
        <Tabs.Screen name="settings" options={{ title: 'הגדרות' }} />
      </Tabs>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <RemindersProvider>
          <ViewDateProvider>
            <Themed />
          </ViewDateProvider>
        </RemindersProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
