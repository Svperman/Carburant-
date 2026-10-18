import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { C } from '@/components/carburant/shared-styles';

// Barre d'onglets en bas de l'écran : Accueil et Stations
export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={C.background}
      indicatorColor={C.border}
      labelStyle={{ selected: { color: C.title } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="stations">
        <NativeTabs.Trigger.Label>Stations</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/stations.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
