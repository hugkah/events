import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../../src/constant/couleur';
import { darkTheme, lightTheme } from '../../src/constant/theme';
import { ThemeContext } from '../../src/context/ThemeContext';
import { requestPasswordReset } from '../../src/services/authService';
import { showToast } from '../../src/utils/toast';

const ForgotPasswordEmailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme, insets);
  
  const [email, setEmail] = useState((params.email as string) || '');
  const [loading, setLoading] = useState(false);

  const handleSendResetEmail = async () => {
    Keyboard.dismiss();
    if (!email) {
      showToast('error', t('auth.forgotPassword.alerts.emailRequiredTitle'), t('auth.forgotPassword.alerts.emailRequiredMessage'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showToast('error', t('auth.forgotPassword.alerts.invalidEmail'), t('auth.forgotPassword.alerts.enterValidEmail'));
      return;
    }

    setLoading(true);
    try {
      const trimmedEmail = email.trim();
      await requestPasswordReset(trimmedEmail);

      showToast('success',
        t('auth.forgotPassword.alerts.emailSentTitle'),
        t('auth.forgotPassword.alerts.emailSentMessage', { email: email })
      );
      router.push({
        pathname: '/(auth)/forgot-password-code',
        params: { email: email }
      });
    } catch (error: any) {
      console.error('Erreur envoi email réinitialisation:', error);
      let errorMessage = t('auth.forgotPassword.alerts.error'); // Default error message
      let specificMessage = '';

      if (error && error.status === 404) {
        specificMessage = t('noAccountWithThisEmail');
      } else if (error && error.data && typeof error.data.message === 'string') {
        // Backend specific error message
        specificMessage = error.data.message;
      } else if (error instanceof Error) {
        // Generic JavaScript Error object
        specificMessage = error.message;
      } else if (typeof error === 'string') {
        // If the error is just a string
        specificMessage = error;
      } else {
        // Fallback for any other type of error object
        try {
            specificMessage = JSON.stringify(error);
        } catch (e) {
            specificMessage = "An unknown error occurred.";
        }
      }

      showToast('error', t('auth.forgotPassword.alerts.error'), specificMessage || errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={theme === 'light' ? 'dark-content' : 'light-content'} backgroundColor={currentTheme.backgroundColor} />
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animatable.View animation="fadeIn" duration={600} style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()} disabled={loading}>
                <Ionicons name="arrow-back-outline" size={28} color={BootstrapColors.primary} />
            </TouchableOpacity>
        </Animatable.View>

        <View style={styles.contentContainer}>
            <Animatable.View animation="fadeInUp" duration={800} delay={200} style={styles.iconContainer}>
              <Ionicons name="mail-unread-outline" size={80} color={BootstrapColors.primary} />
            </Animatable.View>

            <Animatable.Text animation="fadeInUp" duration={800} delay={400} style={styles.title}>
              {t('auth.forgotPassword.title')}
            </Animatable.Text>
            <Animatable.Text animation="fadeInUp" duration={800} delay={600} style={styles.subtitle}>
              {t('auth.forgotPassword.subtitle')}
            </Animatable.Text>

            <Animatable.View animation="fadeInUp" duration={800} delay={800} style={styles.formContainer}>
                <View style={styles.inputContainer}>
                    <Ionicons name="mail-outline" size={22} color={currentTheme.textColor} style={styles.inputIcon} />
                    <TextInput
                    style={styles.input}
                    placeholder={t('auth.forgotPassword.emailPlaceholder')}
                    placeholderTextColor={currentTheme.muted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    editable={!loading}
                    />
                </View>

                <TouchableOpacity
                    style={[styles.sendButton, loading && styles.sendButtonDisabled]}
                    onPress={handleSendResetEmail}
                    disabled={loading}
                    activeOpacity={0.8}
                >
                    {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                    ) : (
                    <Text style={styles.sendButtonText}>{t('auth.forgotPassword.sendButton')}</Text>
                    )}
                </TouchableOpacity>

            </Animatable.View>
        </View>

        <Animatable.View animation="fadeIn" duration={800} delay={1200} style={styles.footer}>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')} disabled={loading}>
                <Text style={styles.cancelButtonText}>
                  <Ionicons name="chevron-back" size={16} color={BootstrapColors.primary} />
                  {' '}{t('auth.forgotPassword.cancelButton')}
                </Text>
            </TouchableOpacity>
        </Animatable.View>
      </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (currentTheme: any, insets: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: currentTheme.backgroundColor,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  header: {
    paddingTop: insets.top + 10,
    paddingHorizontal: 20,
    alignItems: 'flex-start',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: currentTheme.cardBackground,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingBottom: 40,
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: `${BootstrapColors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: currentTheme.textColor,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: currentTheme.muted,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  formContainer: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: currentTheme.cardBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: currentTheme.borderColor,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 12,
    opacity: 0.6,
  },
  input: {
    flex: 1,
    height: 55,
    fontSize: 16,
    color: currentTheme.textColor,
  },
  sendButton: {
    backgroundColor: BootstrapColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    height: 55,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: BootstrapColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sendButtonDisabled: {
    backgroundColor: currentTheme.muted,
    elevation: 0,
    shadowOpacity: 0,
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
    paddingTop: 10,
  },
  cancelButtonText: {
    color: BootstrapColors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ForgotPasswordEmailScreen;