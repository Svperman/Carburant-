import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { C } from '@/components/carburant/shared-styles';

// Version web de la barre d'onglets (la barre native n'existe pas dans un navigateur)
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <View style={styles.tabList}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Accueil</TabButton>
          </TabTrigger>
          <TabTrigger name="stations" href="/stations" asChild>
            <TabButton>Stations</TabButton>
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  return (
    // Les props de TabTrigger visent une View ; Pressable accepte les mêmes à l'exécution
    <Pressable {...(props as PressableProps)} style={[styles.tab, isFocused && styles.tabActive]}>
      <Text style={[styles.tabText, isFocused && styles.tabTextActive]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabList: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: 18,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },

  tab: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
  },

  tabActive: {
    backgroundColor: C.dark,
  },

  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },

  tabTextActive: {
    color: C.white,
  },
});
