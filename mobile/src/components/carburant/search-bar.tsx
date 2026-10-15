import { StyleSheet, Text, TextInput, View } from 'react-native';

import { C } from './shared-styles';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchBar({ value, onChangeText }: Props) {
  return (
    <View style={styles.searchContainer}>
      <Text style={styles.searchIcon}>⌕</Text>

      <TextInput
        style={styles.search}
        placeholder="Ville, station, marque..."
        placeholderTextColor="#888"
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    height: 54,
    backgroundColor: C.card,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  searchIcon: {
    fontSize: 25,
    color: '#555',
    marginRight: 8,
  },

  search: {
    flex: 1,
    height: 54,
    fontSize: 16,
    color: C.dark,
  },
});
