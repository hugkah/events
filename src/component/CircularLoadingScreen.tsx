import React, { useEffect, useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { useTranslation } from 'react-i18next';

const CircularLoadingScreen = () => {
  const { t } = useTranslation();
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Animation de rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Animation pulsante
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Spinner circulaire */}
        <View style={styles.spinnerContainer}>
          <Animated.View
            style={[
              styles.spinnerOuter,
              {
                transform: [
                  { rotate: rotateInterpolate },
                  { scale: scaleAnim },
                ],
              },
            ]}
          >
            <View style={styles.spinnerInner} />
          </Animated.View>
          {/* Point central */}
          <View style={styles.centerDot} />
        </View>

        {/* Texte */}
        <View style={styles.textContainer}>
          <Text style={styles.primaryText}>{t('common.loading')}</Text>
          <Text style={styles.secondaryText}>
            {t('common.preparing_everything')}
          </Text>
        </View>

        {/* Dots animés */}
        <View style={styles.dotsContainer}>
          <Animated.Text style={styles.dot}>.</Animated.Text>
          <Animated.Text style={[styles.dot, styles.dot2]}>.</Animated.Text>
          <Animated.Text style={[styles.dot, styles.dot3]}>.</Animated.Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff', // Revert to white background
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerContainer: {
    position: 'relative',
    marginBottom: 40,
  },
  spinnerOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: '#6366f1',
    borderRightColor: '#8b5cf6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'transparent',
    borderBottomColor: '#ec4899',
    borderLeftColor: '#10b981',
  },
  centerDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#6366f1',
    top: '50%',
    left: '50%',
    marginLeft: -6,
    marginTop: -6,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  primaryText: {
    fontSize: 28,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  secondaryText: {
    fontSize: 15,
    color: '#6b7280',
    opacity: 0.8,
  },
  dotsContainer: {
    flexDirection: 'row',
  },
  dot: {
    fontSize: 40,
    color: '#6366f1',
    opacity: 0.7,
  },
  dot2: {
    opacity: 0.5,
  },
  dot3: {
    opacity: 0.3,
  },
});

export default CircularLoadingScreen;
