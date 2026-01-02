import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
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
import { resetPassword } from '../../src/services/authService';
import { showToast } from '../../src/utils/toast';

const ForgotPasswordNewPasswordScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = params.email as string;
  const code = params.code as string;

  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme, insets);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordCriteria, setPasswordCriteria] = useState({
      length: false,
      uppercase: false,
      number: false,
      special: false,
  });

  // Helper component defined inside to have access to styles and t
  const PasswordStrengthIndicator = ({ criteria }: { criteria: any }) => {
    const criteriaList = [
        { key: 'length', text: t('auth.forgotPassword.criteria.length') },
    ];

    return (
        <Animatable.View animation="fadeIn" duration={400}>
            {criteriaList.map(item => (
                <View style={styles.criteriaRow} key={item.key}>
                    <Ionicons 
                        name={criteria[item.key] ? 'checkmark-circle' : 'alert-circle-outline'}
                        size={16}
                        color={criteria[item.key] ? BootstrapColors.success : BootstrapColors.danger}
                    />
                    <Text style={[styles.criteriaText, { color: criteria[item.key] ? BootstrapColors.success : BootstrapColors.danger }]}>
                        {item.text}
                    </Text>
                </View>
            ))}
        </Animatable.View>
    );
  };


  useEffect(() => {
    setPasswordCriteria({
        length: newPassword.length >= 6, // Only check for length
        // Remove other criteria: uppercase, number, special
    });
  }, [newPassword]);

  const areAllCriteriaMet = passwordCriteria.length; // Simplified to only check length
  const passwordsMatch = newPassword && newPassword === confirmPassword;
  const isButtonDisabled = loading || !areAllCriteriaMet || !passwordsMatch;

  const handleResetPassword = async () => {
    Keyboard.dismiss();
    // Re-check `areAllCriteriaMet` directly here to ensure it's evaluated with the latest `newPassword`
    if (loading || !passwordCriteria.length || !passwordsMatch) return; // Simplified condition

    setLoading(true);
    try {
      const trimmedNewPassword = newPassword.trim();
      await resetPassword(email, code, trimmedNewPassword);
      showToast('success', t('auth.forgotPassword.alerts.passwordResetSuccessTitle'), t('auth.forgotPassword.alerts.passwordResetSuccessMessage'));
      router.replace('/(auth)/login');
    } catch (error: any) {
      console.error('Erreur réinitialisation mot de passe:', error);
      showToast('error', t('auth.forgotPassword.alerts.error'), error.message || t('auth.forgotPassword.alerts.genericPasswordResetFail'));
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
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Animatable.View animation="fadeIn" duration={600} style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()} disabled={loading}>
                <Ionicons name="arrow-back-outline" size={28} color={BootstrapColors.primary} />
            </TouchableOpacity>
        </Animatable.View>

        <View style={styles.contentContainer}>
            <Animatable.View animation="fadeInUp" duration={800} delay={200} style={styles.iconContainer}>
              <Ionicons name="lock-closed-outline" size={80} color={BootstrapColors.primary} />
            </Animatable.View>

            <Animatable.Text animation="fadeInUp" duration={800} delay={400} style={styles.title}>
                {t('auth.forgotPassword.newPasswordTitle')}
            </Animatable.Text>
            <Animatable.Text animation="fadeInUp" duration={800} delay={600} style={styles.subtitle}>
                {t('auth.forgotPassword.newPasswordSubtitle')}
            </Animatable.Text>

            <Animatable.View animation="fadeInUp" duration={800} delay={800} style={styles.formContainer}>
                <View style={styles.inputContainer}>
                    <Ionicons name="lock-closed-outline" size={22} color={currentTheme.textColor} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder={t('auth.forgotPassword.newPasswordPlaceholder')}
                        placeholderTextColor={currentTheme.muted}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        editable={!loading}
                    />
                    <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} style={styles.eyeIcon}>
                        <Ionicons name={showNewPassword ? "eye-off-outline" : "eye-outline"} size={24} color={currentTheme.muted} />
                    </TouchableOpacity>
                </View>



                <View style={[styles.inputContainer, { marginTop: 20 }]}>
                    <Ionicons name="lock-closed-outline" size={22} color={currentTheme.textColor} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder={t('auth.forgotPassword.confirmPasswordPlaceholder')}
                        placeholderTextColor={currentTheme.muted}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        editable={!loading}
                    />
                    <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                        <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={24} color={currentTheme.muted} />
                    </TouchableOpacity>
                </View>
                
                {newPassword.length > 0 && confirmPassword.length > 0 && (
                    <View style={styles.passwordInfoRow}>
                        <Animatable.Text animation="fadeIn" style={[styles.matchText, passwordsMatch ? styles.matchTextSuccess : styles.matchTextError]}>
                            {passwordsMatch ? t('auth.forgotPassword.passwordsMatch') : t('auth.forgotPassword.passwordsMismatch')}
                        </Animatable.Text>
                        <Animatable.Text animation="fadeIn" style={[styles.criteriaText, { color: passwordCriteria.length ? BootstrapColors.success : BootstrapColors.danger }]}>
                            {t('auth.forgotPassword.criteria.length')}
                        </Animatable.Text>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.resetButton, isButtonDisabled && styles.resetButtonDisabled]}
                    onPress={handleResetPassword}
                    disabled={isButtonDisabled}
                    activeOpacity={0.8}
                >
                    {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                    ) : (
                    <Text style={styles.resetButtonText}>{t('auth.forgotPassword.resetButton')}</Text>
                    )}
                </TouchableOpacity>
            </Animatable.View>
        </View>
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
    eyeIcon: {
        padding: 8,
    },
    resetButton: {
        backgroundColor: BootstrapColors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        height: 55,
        borderRadius: 12,
        marginTop: 30,
        shadowColor: BootstrapColors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    resetButtonDisabled: {
        backgroundColor: currentTheme.muted,
        elevation: 0,
        shadowOpacity: 0,
    },
    resetButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    criteriaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        paddingLeft: 5,
    },
    criteriaText: {
        marginLeft: 8,
        fontSize: 14,
    },
    matchText: {
        textAlign: 'center',
        marginTop: 10,
        fontSize: 14,
        fontWeight: '600',
    },
    matchTextSuccess: {
        color: BootstrapColors.success,
    },
    matchTextError: {
        color: BootstrapColors.danger,
    },
    passwordInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        paddingHorizontal: 5, // Small padding to match other elements
    },
});

export default ForgotPasswordNewPasswordScreen;