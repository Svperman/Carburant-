import { DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { C } from '@/components/carburant/shared-styles';

SplashScreen.preventAutoHideAsync();

// Thème clair aux couleurs de l'appli
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: C.background,
    card: C.background,
    text: C.title,
    primary: C.dark,
  },
};

export default function RootLayout() {
  useEffect(() => {
    // L'écran de démarrage (icône sur fond crème) disparaît dès que l'appli est prête
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={theme}>
      <AppTabs />
    </ThemeProvider>
  );
}
