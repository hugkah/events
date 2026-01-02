import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Text, TextInput } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { useTranslation } from 'react-i18next'; // Ajout de useTranslation

interface InputPriceProps {
  initialMaxPrice?: number;
  onChange: (range: { min: number; max: number }) => void;
}

const InputPrice: React.FC<InputPriceProps> = ({ initialMaxPrice = 100, onChange }) => {
  const { t } = useTranslation(); // Utilisation de useTranslation
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice.toString());

  const handleMaxPriceChange = useCallback((text: string) => {
    const numericValue = parseInt(text, 10);
    const newMaxPrice = isNaN(numericValue) ? '' : numericValue.toString();
    setMaxPrice(newMaxPrice);

    // Si la valeur est vide ou non numérique, on peut vouloir ne pas filtrer sur le prix,
    // ou utiliser une valeur par défaut. Ici, on envoie 0 pour min et la valeur saisie (ou 0 si vide/non num) pour max.
    onChange({ min: 0, max: isNaN(numericValue) ? 0 : numericValue });
  }, [onChange]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('mySheet.maxPrice')}</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={maxPrice}
        onChangeText={handleMaxPriceChange}
        placeholder={t('mySheet.pricePlaceholder')}
        placeholderTextColor={BootstrapColors.info}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    width: '100%',
  },
  label: {
    fontWeight: 'bold',
    fontSize: 16,
    color: BootstrapColors.black,
    marginBottom: 10,
  },
  input: {
    height: 40,
    borderColor: BootstrapColors.bordureBouton,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 16,
    color: BootstrapColors.black,
  },
});

export default InputPrice;