import { StyleSheet } from 'react-native';

// Couleurs de l'appli Carburant
export const C = {
  background: '#F2F0E6',
  card: '#FFFFFF',
  dark: '#222222',
  title: '#171717',
  text: '#333333',
  muted: '#666666',
  subtle: '#777777',
  border: '#E5E2D8',
  white: '#FFFFFF',
};

// Styles réutilisés par plusieurs composants
export const shared = StyleSheet.create({
  sectionTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: C.title,
  },

  sectionSubtitle: {
    fontSize: 13,
    color: C.subtle,
    marginTop: 3,
  },

  loadingCard: {
    backgroundColor: C.card,
    borderRadius: 17,
    padding: 18,
  },

  emptyText: {
    fontSize: 14,
    color: C.muted,
  },
});
