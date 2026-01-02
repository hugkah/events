import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useContext, useEffect, useState } from 'react';
import { ThemeContext } from '../../src/context/ThemeContext';
import { lightTheme, darkTheme } from '../../src/constant/theme';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../src/context/AuthContext';
import { auth } from '../../src/utils/mockFirebase';
import { showToast } from '../../src/utils/toast'; // Import showToast

// Configure Google Auth pour Expo
WebBrowser.maybeCompleteAuthSession();



const LoginScreen = () => {
  const { t } = useTranslation();
  const { theme: appTheme } = useContext(ThemeContext);
  const currentTheme = appTheme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  // Configuration Google Auth
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: 'YOUR_EXPO_CLIENT_ID',
    webClientId: 'YOUR_WEB_CLIENT_ID',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID',
    iosClientId: 'YOUR_IOS_CLIENT_ID',
  });

  // Gérer la réponse Google
  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      handleGoogleSignIn(authentication!.accessToken);
    }
  }, [response]);

  const validateEmail = (inputEmail: string) => {
    if (!inputEmail) {
      return t('auth.login.alerts.emailRequiredMessage');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inputEmail)) {
      return t('auth.login.alerts.enterValidEmail');
    }
    return '';
  };

  const validatePassword = (inputPassword: string) => {
    if (!inputPassword) {
      return t('auth.login.alerts.passwordRequiredMessage'); // Assuming new translation key
    }
    if (inputPassword.length < 6) {
      return t('auth.login.alerts.passwordLength');
    }
    return '';
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError) { // Clear error if user starts typing after an error
      setEmailError('');
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (passwordError) { // Clear error if user starts typing after an error
      setPasswordError('');
    }
  };

  const handleEmailBlur = () => {
    const error = validateEmail(email);
    setEmailError(error);
  };

  const handlePasswordBlur = () => {
    const error = validatePassword(password);
    setPasswordError(error);
  };

  const handleGoogleSignIn = async (accessToken: string) => {
    setGoogleLoading(true);
    try {
      // Créer les credentials Google avec l'idToken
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

  const handleLogin = async () => {
    // Clear previous errors
    setEmailError('');
    setPasswordError('');

    const emailValidationError = validateEmail(email);
    const passwordValidationError = validatePassword(password);

    if (emailValidationError || passwordValidationError) {
      setEmailError(emailValidationError);
      setPasswordError(passwordValidationError);
      showToast('error', t('common.error'), t('auth.login.alerts.fillAllFields')); // Generic fill all fields error
      return;
    }

    setLoading(true);

    try {
      const trimmedEmail = email.trim();
      const trimmedPassword = password.trim();
      // Use the signIn function from the context
      await signIn({ email: trimmedEmail, password: trimmedPassword });
      // Navigation is now handled by the root layout, no need for router.replace here
    } catch (error: any) {
      // The error is thrown from the authService, so we can display it
      console.error('Erreur de connexion:', error);
      showToast('error', t('auth.login.alerts.loginErrorTitle'), error.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await promptAsync();
    } catch (error) {
      console.error('Erreur démarrage auth Google:', error);
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    router.push({
      pathname: '/(auth)/forgot-password-email',
      params: { email: email }
    });
  };

  const handleRegister = async () => {
    setRegisterLoading(true);
    try {
      router.push('/register');
    } finally {
      setRegisterLoading(false);
    }
  };

  const styles = getStyles(currentTheme);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle={appTheme === 'light' ? "dark-content" : "light-content"} backgroundColor={currentTheme.backgroundColor} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="calendar" size={60} color={currentTheme.BootstrapColors.primary} />
            <Text style={styles.appName}>{t('auth.login.appName')}</Text>
            <Text style={styles.appTagline}>{t('auth.login.appTagline')}</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        <View style={styles.formContainer}>
          <Text style={styles.welcomeTitle}>{t('auth.login.welcomeTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.login.subtitle')}</Text>

          <View style={[styles.inputContainer, emailError ? styles.inputError : {}]}>
            <Ionicons name="mail-outline" size={20} color={currentTheme.textColor} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.login.emailPlaceholder')}
              placeholderTextColor={currentTheme.textColor}
              value={email}
              onChangeText={handleEmailChange}
              onBlur={handleEmailBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading && !googleLoading && !registerLoading}
            />
          </View>
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

          <View style={[styles.inputContainer, passwordError ? styles.inputError : {}]}>
            <Ionicons name="lock-closed-outline" size={20} color={currentTheme.textColor} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.login.passwordPlaceholder')}
              placeholderTextColor={currentTheme.textColor}
              value={password}
              onChangeText={handlePasswordChange}
              onBlur={handlePasswordBlur}
              secureTextEntry={!showPassword}
              autoComplete="password"
              textContentType="password"
              editable={!loading && !googleLoading && !registerLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading || googleLoading || registerLoading}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={currentTheme.textColor}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.optionsContainer}>
            <TouchableOpacity
              style={styles.rememberMeContainer}
              onPress={() => setRememberMe(!rememberMe)}
              disabled={loading || googleLoading || registerLoading}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && <Ionicons name="checkmark" size={14} color={currentTheme.BootstrapColors.light} />}
              </View>
              <Text style={styles.rememberMeText}>{t('auth.login.rememberMe')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleForgotPassword}
              disabled={loading || googleLoading || registerLoading}
            >
              <Text style={[styles.forgotPasswordText, (loading || googleLoading || registerLoading) && styles.disabledText]}>
                {t('auth.login.forgotPassword')}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginButton, (loading || googleLoading || registerLoading) && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={loading || googleLoading || registerLoading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={currentTheme.BootstrapColors.light} />
            ) : (
              <View style={styles.loginButtonContent}>
                <Text style={styles.loginButtonText}>{t('auth.login.loginButton')}</Text>
                <Ionicons name="arrow-forward" size={20} color={currentTheme.BootstrapColors.light} />
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.separatorText}>{t('auth.login.orContinueWith')}</Text>
            <View style={styles.separatorLine} />
          </View>

          <TouchableOpacity
            style={[styles.googleButton, (loading || googleLoading || registerLoading) && styles.googleButtonDisabled]}
            onPress={handleGoogleLogin}
            disabled={loading || googleLoading || registerLoading}
          >
            {googleLoading ? (
              <ActivityIndicator size="small" color={currentTheme.textColor} />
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

          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>{t('auth.login.noAccount')}</Text>
            <TouchableOpacity
              onPress={handleRegister}
              disabled={loading || googleLoading || registerLoading}
            >
              {registerLoading ? (
                <ActivityIndicator size="small" color={currentTheme.BootstrapColors.primary} />
              ) : (
                <Text style={[styles.registerLink, (loading || googleLoading || registerLoading) && styles.disabledText]}>
                  {t('auth.login.createAccount')}
                </Text>
              )}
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
    backgroundColor: theme.backgroundColor,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
    backgroundColor: theme.cardBackground,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    ...Platform.select({
      ios: {
        shadowColor: theme.textColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  logoContainer: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.BootstrapColors.primary,
    marginTop: 10,
  },
  appTagline: {
    fontSize: 14,
    color: theme.textColor,
    marginTop: 5,
    fontStyle: 'italic',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 25,
    paddingTop: 40,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.textColor,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: theme.textColor,
    marginBottom: 30,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.cardBackground,
    borderRadius: 12,
    marginBottom: 20,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: theme.borderColor,
    ...Platform.select({
      ios: {
        shadowColor: theme.textColor,
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 55,
    fontSize: 16,
    color: theme.textColor,
  },
  eyeIcon: {
    padding: 5,
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: theme.BootstrapColors.primary,
    borderRadius: 4,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.BootstrapColors.primary,
  },
  rememberMeText: {
    fontSize: 14,
    color: theme.textColor,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: theme.BootstrapColors.primary,
    fontWeight: '500',
  },
  loginButton: {
    backgroundColor: theme.BootstrapColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 55,
    borderRadius: 12,
    marginBottom: 25,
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
  loginButtonDisabled: {
    backgroundColor: theme.BootstrapColors.secondary,
    opacity: 0.7,
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    color: theme.BootstrapColors.light,
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 8,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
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
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.cardBackground,
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.borderColor,
    marginBottom: 30,
    ...Platform.select({
      ios: {
        shadowColor: theme.textColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  googleButtonDisabled: {
    opacity: 0.5,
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
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    fontSize: 14,
    color: theme.textColor,
  },
  registerLink: {
    fontSize: 14,
    color: theme.BootstrapColors.primary,
    fontWeight: 'bold',
  },
  disabledText: {
    opacity: 0.5,
  },
});

export default LoginScreen;