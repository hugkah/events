import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  TouchableOpacity,
  View
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../../src/constant/couleur';
import { darkTheme, lightTheme } from '../../src/constant/theme';
import { ThemeContext } from '../../src/context/ThemeContext';
import { requestPasswordReset, verifyPasswordResetCode } from '../../src/services/authService';
import { showToast } from '../../src/utils/toast';

const CODE_LENGTH = 6;

const ForgotPasswordCodeScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = params.email as string;

  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme, insets);
  
  const [code, setCode] = useState<string[]>(new Array(CODE_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  
  const inputs = useRef<Array<TextInput | null>>(new Array(CODE_LENGTH).fill(null));

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const handleInputChange = (text: string, index: number) => {
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);

    if (text && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };
  
  const handleVerifyCode = async () => {
    Keyboard.dismiss();
    const finalCode = code.join('');
    if (finalCode.length !== CODE_LENGTH) {
      showToast('error', t('auth.forgotPassword.alerts.invalidCodeTitle'), t('auth.forgotPassword.alerts.invalidCodeMessage'));
      return;
    }
    
    setLoading(true);
    try {
      await verifyPasswordResetCode(email, finalCode);
      showToast('success', t('auth.forgotPassword.alerts.codeVerifiedTitle'), t('auth.forgotPassword.alerts.codeVerifiedMessage'));
      router.push({
        pathname: '/(auth)/forgot-password-new-password',
        params: { email: email, code: finalCode }
      });
    } catch (error: any) {
      console.error('Erreur vérification code:', error);
      showToast('error', t('auth.forgotPassword.alerts.error'), error.message || t('auth.forgotPassword.alerts.genericCodeVerificationFail'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResendLoading(true);
    try {
        await requestPasswordReset(email);
        showToast('success', t('auth.forgotPassword.alerts.emailSentTitle'), t('auth.forgotPassword.alerts.emailSentMessage', { email }));
        setCountdown(60);
    } catch (error: any) {
        showToast('error', t('auth.forgotPassword.alerts.error'), error.message);
    } finally {
        setResendLoading(false);
    }
  };
  
  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle={theme === 'light' ? 'dark-content' : 'light-content'} backgroundColor={currentTheme.backgroundColor} />
      <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        <Animatable.View animation="fadeIn" duration={600} style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()} disabled={loading}>
                <Ionicons name="arrow-back-outline" size={28} color={BootstrapColors.primary} />
            </TouchableOpacity>
        </Animatable.View>

        <View style={styles.contentContainer}>
            <Animatable.View animation="fadeInUp" duration={800} delay={200} style={styles.iconContainer}>
              <Ionicons name="shield-checkmark-outline" size={80} color={BootstrapColors.primary} />
            </Animatable.View>

            <Animatable.Text animation="fadeInUp" duration={800} delay={400} style={styles.title}>
              {t('auth.forgotPassword.verifyCodeTitle')}
            </Animatable.Text>
            <Animatable.Text animation="fadeInUp" duration={800} delay={600} style={styles.subtitle}>
              {t('auth.forgotPassword.verifyCodeSubtitle', { email: '' })}
              <Text style={{fontWeight: 'bold', color: currentTheme.textColor}}>{email}</Text>
            </Animatable.Text>

            <Animatable.View animation="fadeInUp" duration={800} delay={800} style={styles.formContainer}>
                <View style={styles.codeInputContainer}>
                    {code.map((digit, index) => (
                        <TextInput
                            key={index}
                            ref={ref => inputs.current[index] = ref}
                            style={[styles.codeInput, code[index] ? styles.codeInputFilled : {}]}
                            keyboardType="number-pad"
                            maxLength={1}
                            value={digit}
                            onChangeText={(text) => handleInputChange(text, index)}
                            onKeyPress={(e) => handleKeyPress(e, index)}
                            editable={!loading}
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={[styles.verifyButton, (loading || code.join('').length !== CODE_LENGTH) && styles.verifyButtonDisabled]}
                    onPress={handleVerifyCode}
                    disabled={loading || code.join('').length !== CODE_LENGTH}
                    activeOpacity={0.8}
                >
                    {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                    ) : (
                    <Text style={styles.verifyButtonText}>{t('auth.forgotPassword.verifyButton')}</Text>
                    )}
                </TouchableOpacity>

            </Animatable.View>
        </View>

        <Animatable.View animation="fadeIn" duration={800} delay={1200} style={styles.footer}>
            <TouchableOpacity onPress={handleResendCode} disabled={countdown > 0 || resendLoading}>
                <Text style={[styles.resendCodeText, (countdown > 0 || resendLoading) && styles.resendCodeDisabled]}>
                    {resendLoading ? t('auth.forgotPassword.resending') : (countdown > 0 ? t('auth.forgotPassword.resendCodeIn', { count: countdown }) : t('auth.forgotPassword.resendCode'))}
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
    paddingHorizontal: 10,
  },
  formContainer: {
    width: '100%',
  },
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 30,
  },
  codeInput: {
    width: 48,
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: currentTheme.borderColor,
    backgroundColor: currentTheme.cardBackground,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    color: currentTheme.textColor,
  },
  codeInputFilled: {
    borderColor: BootstrapColors.primary,
    color: BootstrapColors.primary,
  },
  verifyButton: {
    backgroundColor: BootstrapColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    height: 55,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: BootstrapColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  verifyButtonDisabled: {
    backgroundColor: currentTheme.muted,
    elevation: 0,
    shadowOpacity: 0,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
    paddingTop: 10,
  },
  resendCodeText: {
    color: BootstrapColors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  resendCodeDisabled: {
    color: currentTheme.muted,
    opacity: 0.7,
  },
});

export default ForgotPasswordCodeScreen;
