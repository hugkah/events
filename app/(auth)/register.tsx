import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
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
import { ThemeContext } from '../../src/context/ThemeContext';
import { lightTheme, darkTheme } from '../../src/constant/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import authService from '../../src/services/authService';
import { auth } from '../../src/utils/mockFirebase';
import { showToast } from '../../src/utils/toast';

WebBrowser.maybeCompleteAuthSession();

const RegisterScreen = () => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // State variables for errors
  const [firstNameError, setFirstNameError] = useState('');
  const [lastNameError, setLastNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [termsError, setTermsError] = useState('');

  const [passwordStrength, setPasswordStrength] = useState(0); // 0-5 for strength

  const router = useRouter();

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: 'YOUR_EXPO_CLIENT_ID',
    webClientId: 'YOUR_WEB_CLIENT_ID',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID',
    iosClientId: 'YOUR_IOS_CLIENT_ID',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      handleGoogleSignIn(authentication!.accessToken);
    }
  }, [response]);

  // Validation functions
  const validateFirstName = (name: string) => {
    if (!name) return t('auth.register.alerts.firstNameRequired');
    if (name.length < 2) return t('auth.register.alerts.firstNameTooShort');
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(name)) return t('auth.register.alerts.firstNameInvalid');
    return '';
  };

  const validateLastName = (name: string) => {
    if (!name) return t('auth.register.alerts.lastNameRequired');
    if (name.length < 2) return t('auth.register.alerts.lastNameTooShort');
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(name)) return t('auth.register.alerts.lastNameInvalid');
    return '';
  };

  const validateEmail = (email: string) => {
    if (!email) return t('auth.register.alerts.emailRequired');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return t('auth.register.alerts.invalidEmail');
    return '';
  };

  const checkPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++; // Special character
    return strength;
  };

  const validatePassword = (password: string) => {
    if (!password) return t('auth.register.alerts.passwordRequired');
    if (password.length < 8) return t('auth.register.alerts.passwordTooShort');
    if (!/[A-Z]/.test(password)) return t('auth.register.alerts.passwordMissingUppercase');
    if (!/[a-z]/.test(password)) return t('auth.register.alerts.passwordMissingLowercase'); // New translation key needed
    if (!/[0-9]/.test(password)) return t('auth.register.alerts.passwordMissingNumber');
    if (!/[^A-Za-z0-9]/.test(password)) return t('auth.register.alerts.passwordMissingSpecial');
    return '';
  };

  const validateConfirmPassword = (password: string, confirmPassword: string) => {
    if (!confirmPassword) return t('auth.register.alerts.confirmPasswordRequired');
    if (password !== confirmPassword) return t('auth.register.alerts.passwordsMismatch');
    return '';
  };

  const validateTerms = (accepted: boolean) => {
    if (!accepted) return t('auth.register.alerts.termsRequiredMessage');
    return '';
  };

  const updateFormData = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear errors when user starts typing again and re-evaluate password strength
    switch (field) {
      case 'firstName': setFirstNameError(''); break;
      case 'lastName': setLastNameError(''); break;
      case 'email': setEmailError(''); break;
      case 'password':
        setPasswordError('');
        setPasswordStrength(checkPasswordStrength(value));
        break;
      case 'confirmPassword': setConfirmPasswordError(''); break;
    }
  };

  const handleGoogleSignIn = async (accessToken: string) => {
    setGoogleLoading(true);
    try {
      const googleCredential = auth.GoogleAuthProvider.credential(
        response?.type === 'success' ? response.authentication?.idToken : null,
        accessToken
      );

      await auth.signInWithCredential(auth, googleCredential);
      console.log('Connexion Google réussie !');
      router.replace('/(drawer)/home');
    } catch (error: any) {
      console.error('Erreur connexion Google:', error);
      showToast('error', t('auth.login.alerts.error'), t('auth.login.alerts.googleLoginFail'));
    } finally {
      setGoogleLoading(false);
    }
  };

  // Helper functions for password strength indicator
  const getStrengthColor = (strength: number) => {
    const { BootstrapColors } = currentTheme;
    switch (strength) {
      case 0: return '#ccc';
      case 1: return BootstrapColors.danger;
      case 2: return BootstrapColors.warning;
      case 3: return BootstrapColors.info;
      case 4: return BootstrapColors.success;
      case 5: return BootstrapColors.primary;
      default: return '#ccc';
    }
  };

  const getStrengthText = (strength: number) => {
    switch (strength) {
      case 0: return t('auth.register.passwordStrength.none');
      case 1: return t('auth.register.passwordStrength.weak');
      case 2: return t('auth.register.passwordStrength.fair');
      case 3: return t('auth.register.passwordStrength.good');
      case 4: return t('auth.register.passwordStrength.strong');
      case 5: return t('auth.register.passwordStrength.veryStrong');
      default: return '';
    }
  };

  const handleGoogleLogin = () => {
    promptAsync();
  };

  const handleRegister = async () => {
    // Reset previous errors
    setFirstNameError('');
    setLastNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setTermsError('');

    // Perform validation
    const fNameError = validateFirstName(formData.firstName);
    const lNameError = validateLastName(formData.lastName);
    const mailError = validateEmail(formData.email);
    const pwdError = validatePassword(formData.password);
    const confirmPwdError = validateConfirmPassword(formData.password, formData.confirmPassword);
    const termError = validateTerms(acceptTerms);

    // Set errors if any
    if (fNameError || lNameError || mailError || pwdError || confirmPwdError || termError) {
      setFirstNameError(fNameError);
      setLastNameError(lNameError);
      setEmailError(mailError);
      setPasswordError(pwdError);
      setConfirmPasswordError(confirmPwdError);
      setTermsError(termError);
      if (termError) {
        showToast('error', t('common.error'), termError);
      }
      return; // Stop submission
    }

    setLoading(true);
    try {
      await authService.register(formData);
      showToast('success', t('auth.register.alerts.success'), t('auth.register.alerts.accountCreated'));
      router.push('/(auth)/login');
    } catch (error: any) {
      showToast('error', t('auth.register.alerts.error'), error.message || t('auth.register.alerts.registrationFail'));
    } finally {
      setLoading(false);
    }
  };

  const styles = getStyles(currentTheme);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={theme === 'light' ? "dark-content" : "light-content"} backgroundColor={currentTheme.backgroundColor} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={currentTheme.headerTextColor} />
          </TouchableOpacity>
          <View style={styles.logoContainer}>
            <Ionicons name="calendar" size={50} color={currentTheme.BootstrapColors.primary} />
            <Text style={styles.appName}>{t('auth.register.appName')}</Text>
            <Text style={styles.appTagline}>{t('auth.register.appTagline')}</Text>
          </View>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.welcomeTitle}>{t('auth.register.welcomeTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.register.subtitle')}</Text>

          <View style={styles.row}>
            <View style={[styles.inputContainer, styles.halfInput, firstNameError ? styles.inputError : {}]}>
              <TextInput
                style={styles.input}
                placeholder={t('auth.register.firstNamePlaceholder')}
                placeholderTextColor={currentTheme.BootstrapColors.secondary}
                value={formData.firstName}
                onChangeText={(text: string) => updateFormData('firstName', text)}
                editable={!loading && !googleLoading}
              />
            </View>
            <View style={styles.spacer} />
            <View style={[styles.inputContainer, styles.halfInput, lastNameError ? styles.inputError : {}]}>
              <TextInput
                style={styles.input}
                placeholder={t('auth.register.lastNamePlaceholder')}
                placeholderTextColor={currentTheme.BootstrapColors.secondary}
                value={formData.lastName}
                onChangeText={(text: string) => updateFormData('lastName', text)}
                editable={!loading && !googleLoading}
              />
            </View>
          </View>
          {(firstNameError || lastNameError) &&
            <View style={styles.row}>
              <Text style={[styles.errorText, styles.halfInput]}>{firstNameError}</Text>
              <View style={styles.spacer} />
              <Text style={[styles.errorText, styles.halfInput]}>{lastNameError}</Text>
            </View>
          }

          <View style={[styles.inputContainer, emailError ? styles.inputError : {}]}>
            <Ionicons name="mail-outline" size={20} color={currentTheme.BootstrapColors.secondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.register.emailPlaceholder')}
              placeholderTextColor={currentTheme.BootstrapColors.secondary}
              value={formData.email}
              onChangeText={(text: string) => updateFormData('email', text)}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading && !googleLoading}
            />
          </View>
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}


          <View style={[styles.inputContainer, passwordError ? styles.inputError : {}]}>
            <Ionicons name="lock-closed-outline" size={20} color={currentTheme.BootstrapColors.secondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.register.passwordPlaceholder')}
              placeholderTextColor={currentTheme.BootstrapColors.secondary}
              value={formData.password}
              onChangeText={(text: string) => updateFormData('password', text)}
              secureTextEntry={!showPassword}
              editable={!loading && !googleLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading || googleLoading}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={currentTheme.BootstrapColors.secondary}
              />
            </TouchableOpacity>
          </View>
          {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
          
          <View style={styles.strengthIndicatorContainer}>
            <View style={[styles.strengthBar, { width: `${passwordStrength * 20}%`, backgroundColor: getStrengthColor(passwordStrength)}]} />
          </View>
          <Text style={[styles.strengthText, {color: getStrengthColor(passwordStrength)}]}>{getStrengthText(passwordStrength)}</Text>

          <View style={[styles.inputContainer, confirmPasswordError ? styles.inputError : {}]}>
            <Ionicons name="lock-closed-outline" size={20} color={currentTheme.BootstrapColors.secondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.register.confirmPasswordPlaceholder')}
              placeholderTextColor={currentTheme.BootstrapColors.secondary}
              value={formData.confirmPassword}
              onChangeText={(text: string) => updateFormData('confirmPassword', text)}
              secureTextEntry={!showConfirmPassword}
              editable={!loading && !googleLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={loading || googleLoading}
            >
              <Ionicons
                name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={currentTheme.BootstrapColors.secondary}
              />
            </TouchableOpacity>
          </View>
          {confirmPasswordError ? <Text style={styles.errorText}>{confirmPasswordError}</Text> : null}


          <View style={styles.termsContainer}>
            <TouchableOpacity
              style={styles.termsCheckboxContainer}
              onPress={() => {
                setAcceptTerms(!acceptTerms);
                if (termsError) setTermsError('');
              }}
              disabled={loading || googleLoading}
            >
              <View style={[styles.checkbox, acceptTerms && styles.checkboxChecked, termsError ? styles.inputError : {}]}>
                {acceptTerms && <Ionicons name="checkmark" size={14} color={currentTheme.BootstrapColors.light} />}
              </View>
              <Text style={styles.termsText}>
                {t('auth.register.termsPrefix')}
                <Text style={styles.termsLink} onPress={() => WebBrowser.openBrowserAsync('https://example.com/terms')}>{t('auth.register.termsLink')}</Text>
                {t('auth.register.termsMiddle')}
                <Text style={styles.termsLink} onPress={() => WebBrowser.openBrowserAsync('https://example.com/privacy')}>{t('auth.register.privacyLink')}</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.registerButton, (loading || googleLoading) && styles.disabled]}
            onPress={handleRegister}
            disabled={loading || googleLoading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={currentTheme.BootstrapColors.light} />
            ) : (
              <>
                <Text style={styles.registerButtonText}>{t('auth.register.registerButton')}</Text>
                <Ionicons name="person-add" size={20} color={currentTheme.BootstrapColors.light} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorText}>{t('auth.register.orRegisterWith')}</Text>
            <View style={styles.separatorLine} />
          </View>

          <TouchableOpacity
            style={[styles.googleButton, (loading || googleLoading) && styles.disabled]}
            onPress={handleGoogleLogin}
            disabled={loading || googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator size="small" color={currentTheme.BootstrapColors.secondary} />
            ) : (
              <>
                <Image
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png' }}
                  style={styles.googleIcon}
                />
                <Text style={styles.googleButtonText}>{t('auth.login.googleLoginButton')}</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>{t('auth.register.alreadyAccount')}</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')} disabled={loading || googleLoading}>
              <Text style={[styles.loginLink, (loading || googleLoading) && styles.disabledText]}>{t('auth.register.loginLink')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (theme: typeof lightTheme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.backgroundColor,
  },
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 30,
    paddingBottom: 20,
    backgroundColor: theme.cardBackground,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 30,
    padding: 8,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 5,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.BootstrapColors.primary,
    marginTop: 4,
  },
  appTagline: {
    fontSize: 14,
    color: theme.textColor,
    marginTop: 2,
    fontStyle: 'italic',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 25,
    paddingTop: 15,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.textColor,
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: theme.textColor,
    marginBottom: 15,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    flex: 1,
  },
  spacer: {
    width: 15,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: theme.borderColor,
    marginBottom: 5,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  inputError: {
    borderColor: theme.BootstrapColors.danger,
  },
  errorText: {
    color: theme.BootstrapColors.danger,
    fontSize: 12,
    paddingLeft: 5,
    marginBottom: 10,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 45,
    fontSize: 16,
    color: theme.textColor,
  },
  eyeIcon: {
    padding: 5,
  },
  strengthIndicatorContainer: {
    height: 4,
    backgroundColor: theme.borderColor,
    borderRadius: 2,
    marginTop: 4,
    marginBottom: 4,
  },
  strengthBar: {
    height: '100%',
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 10,
  },
  termsContainer: {
    marginBottom: 20,
  },
  termsCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: theme.BootstrapColors.primary,
    borderRadius: 4,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: theme.BootstrapColors.primary,
  },
  termsText: {
    flex: 1,
    fontSize: 14,
    color: theme.textColor,
    lineHeight: 20,
  },
  termsLink: {
    color: theme.BootstrapColors.primary,
    fontWeight: '500',
  },
  registerButton: {
    backgroundColor: theme.BootstrapColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: 12,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: theme.BootstrapColors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  registerButtonText: {
    color: theme.BootstrapColors.light,
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.borderColor,
  },
  separatorText: {
    marginHorizontal: 15,
    color: theme.textColor,
    fontSize: 14,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  loginText: {
    fontSize: 14,
    color: theme.textColor,
  },
  loginLink: {
    fontSize: 14,
    color: theme.BootstrapColors.primary,
    fontWeight: 'bold',
  },
  disabled: {
    opacity: 0.7,
  },
  disabledText: {
    opacity: 0.7,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.cardBackground,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.borderColor,
    marginBottom: 30,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  googleButtonText: {
    color: theme.textColor,
    fontSize: 16,
    fontWeight: '500',
  },
});

export default RegisterScreen;
