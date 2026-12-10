/**
 * מסך שגיאה: במקום שהאפליקציה תיסגר בלי הסבר, מציגים את השגיאה כדי שאפשר יהיה לצלם ולתקן.
 * בלי גופנים מיוחדים ובלי תלות בשאר האפליקציה, כדי שיעבוד גם כשמשהו אחר נשבר.
 */
import React, { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Pressable, ScrollView, Text, View } from 'react-native';


export function errorText(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}\n\n${(e.stack ?? '').split('\n').slice(0, 12).join('\n')}`;
  return String(e);
}

export function CrashScreen({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#FFF6F5', paddingTop: 60, paddingHorizontal: 18 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#B42318', textAlign: 'center' }}>משהו השתבש</Text>
      <Text style={{ fontSize: 15, color: '#1F2328', textAlign: 'center', marginVertical: 10 }}>
        צלם את המסך הזה ושלח אותו, כדי שאפשר יהיה לתקן.
      </Text>
      <ScrollView style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 10, padding: 10 }}>
        <Text selectable style={{ fontSize: 12, color: '#1F2328', writingDirection: 'ltr', textAlign: 'left' }}>
          {errorText(error)}
        </Text>
      </ScrollView>
      {onRetry && (
        <Pressable onPress={onRetry} style={{ marginVertical: 16, padding: 12, borderRadius: 10, backgroundColor: '#1D4E89' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 16, textAlign: 'center' }}>לנסות שוב</Text>
        </Pressable>
      )}
    </View>
  );
}

/** תופס שגיאות בציור המסכים (כולל טעינת הקוד של המסכים) */
export class CrashBoundary extends React.Component<{ children: React.ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  private unsub?: () => void;
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  componentDidMount() {
    this.unsub = onFatalError((error) => this.setState({ error }));
  }
  componentWillUnmount() {
    this.unsub?.();
  }
  render() {
    if (this.state.error) return <CrashScreen error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}

// שגיאות שלא בציור (למשל בלחיצה): לא לסגור את האפליקציה, אלא להציג
const listeners = new Set<(e: unknown) => void>();
let pending: unknown = null;
export function onFatalError(fn: (e: unknown) => void): () => void {
  listeners.add(fn);
  if (pending) fn(pending);
  return () => listeners.delete(fn);
}

export function installGlobalErrorHandler() {
  const EU = (globalThis as unknown as { ErrorUtils?: { getGlobalHandler(): (e: unknown, f?: boolean) => void; setGlobalHandler(h: (e: unknown, f?: boolean) => void): void } }).ErrorUtils;
  if (!EU) return;
  const prev = EU.getGlobalHandler();
  EU.setGlobalHandler((e, isFatal) => {
    if (!isFatal) return prev(e, isFatal);
    pending = e;
    if (listeners.size === 0) return prev(e, isFatal);
    listeners.forEach((fn) => fn(e));
  });
}
