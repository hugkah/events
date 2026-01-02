import React, { useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  Linking,
  StatusBar
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@rneui/base';
import { BootstrapColors } from '../constant/couleur';
import { useTranslation } from 'react-i18next';

import * as Notifications from 'expo-notifications';
import * as Localization from 'expo-localization';
import { useRouter } from 'expo-router';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';
import { updateUserLanguagePreference } from '../utils/api'; // Import the new API utility
import { useAuth } from '../context/AuthContext'; // Import useAuth hook

type SettingItemProps = {
  icon: { name: string; type: string };
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  showArrow?: boolean;
  color?: string;
};

type SectionProps = {
  title: string;
  children: React.ReactNode;
};

const SettingsScreen = ({ navigation }: any) => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets(); // Declared insets here
  const styles = getStyles(currentTheme);
  const { user, signOut: authSignOut } = useAuth(); // Get user and signOut from AuthContext

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [appVersion] = useState('1.0.0');

  useEffect(() => {
    // No need for local Firebase auth listener here, AuthContext handles it
    loadUserPreferences();
  }, []);

  const loadUserPreferences = async () => {
    try {
      const notificationsPermission = await Notifications.getPermissionsAsync();
      setNotificationsEnabled(notificationsPermission.granted);
    } catch (error) {
  
    }
  };

  const handleNotificationToggle = async (value: boolean) => {
    setNotificationsEnabled(value);
    if (value) {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('settings.alerts.permissionRequiredTitle'), t('settings.alerts.notificationsRequiredMessage'));
        setNotificationsEnabled(false);
      }
    }
  };

  const handleDarkModeToggle = (value: boolean) => {
    toggleTheme();
  };

  const handleEmailNotificationsToggle = (value: boolean) => {
    setEmailNotifications(value);
  };

  const handleLanguageChange = () => {
    const setLanguage = async (lang: string) => {
      try {
        await i18n.changeLanguage(lang);
        await AsyncStorage.setItem('user-language', lang);
        
        // Update language preference in the backend
        if (user && user.id) { // Use user.id from AuthContext (which is the backend database ID)
          await updateUserLanguagePreference(user.id, lang);
          Alert.alert(t('settings.alerts.successTitle'), t('settings.alerts.languageUpdatedSuccess'));
        } else {
          Alert.alert(t('settings.alerts.warningTitle'), t('settings.alerts.loginToSaveLanguage'));
        }
      } catch (e: any) {
        Alert.alert(t('settings.alerts.errorTitle'), e.message || t('settings.alerts.languageUpdateError'));
      }
    };

    Alert.alert(t('settings.item.language'), t('settings.alerts.selectLanguageMessage'), [
      { text: t('settings.languages.fr'), onPress: () => setLanguage('fr') },
      { text: t('settings.languages.en'), onPress: () => setLanguage('en') },
      { text: t('settings.alerts.cancelButton'), style: 'cancel' },
    ]);
  };

  const handleSignOut = () => {
    Alert.alert(t('settings.alerts.logoutTitle'), t('settings.alerts.logoutMessage'), [
      { text: t('settings.alerts.cancelButton'), style: 'cancel' },
      { text: t('settings.alerts.logoutButton'), style: 'destructive', onPress: authSignOut }, // Use authSignOut from context
    ]);
  };

  const handleClearCache = () => {
    Alert.alert(t('settings.item.clearCache'), t('settings.alerts.clearCacheMessage'), [
      { text: t('settings.alerts.cancelButton'), style: 'cancel' },
      { text: t('settings.alerts.clearCacheConfirmButton'), style: 'destructive', onPress: () => Alert.alert(t('settings.alerts.successTitle'), t('settings.alerts.cacheClearedSuccess')) },
    ]);
  };

  const handleContactSupport = () => Linking.openURL('mailto:support@yourapp.com');
  const handleRateApp = () => Linking.openURL('https://play.google.com/store/apps/details?id=com.yourapp');
  const handlePrivacyPolicy = () => Linking.openURL('https://yourapp.com/privacy');
  const handleTermsOfService = () => Linking.openURL('https://yourapp.com/terms');

  const getLanguageName = (code: string) => t(`settings.languages.${code}`);

  const SettingItem: React.FC<SettingItemProps> = ({ icon, title, subtitle, onPress, showSwitch = false, switchValue = false, onSwitchChange, showArrow = true, color = currentTheme.textColor }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress && !showSwitch}>
      <View style={styles.settingLeft}>
        <Icon name={icon.name} type={icon.type} size={24} color={color} containerStyle={styles.settingIcon}/>
        <View style={styles.settingTextContainer}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingRight}>
        {showSwitch && <Switch value={switchValue} onValueChange={onSwitchChange} trackColor={{ false: '#767577', true: BootstrapColors.primary }}/>}
        {showArrow && !showSwitch && <Icon name="chevron-right" type="material-community" size={20} color={currentTheme.textColor} style={{opacity: 0.5}} />}
      </View>
    </TouchableOpacity>
  );

  const Section: React.FC<SectionProps> = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  return (
    <>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
        <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => { navigation.goBack(); navigation.openDrawer(); }}>
            <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('settings.headerTitle')}</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <Section title={t('settings.sections.account')}>
            <SettingItem icon={{ name: 'account', type: 'material-community' }} title={t('settings.item.profileTitle')} subtitle={t('settings.item.profileSubtitle')} onPress={() => navigation.navigate('profile')}/>
            {user ? (
              <SettingItem icon={{ name: 'logout', type: 'material-community' }} title={t('settings.item.logoutTitle')} onPress={handleSignOut} color={BootstrapColors.danger} showArrow={false}/>
            ) : (
              <SettingItem icon={{ name: 'login', type: 'material-community' }} title={t('settings.item.loginTitle')} onPress={() => router.replace('/(auth)/login')} color={BootstrapColors.primary}/>
            )}
          </Section>

          <Section title={t('settings.sections.notifications')}>
            <SettingItem icon={{ name: 'bell', type: 'material-community' }} title={t('settings.item.pushNotifications')} showSwitch={true} switchValue={notificationsEnabled} onSwitchChange={handleNotificationToggle} showArrow={false}/>
            <SettingItem icon={{ name: 'email', type: 'material-community' }} title={t('settings.item.emailNotifications')} showSwitch={true} switchValue={emailNotifications} onSwitchChange={handleEmailNotificationsToggle} showArrow={false}/>
          </Section>

          <Section title={t('settings.sections.appearance')}>
            <SettingItem icon={{ name: 'theme-light-dark', type: 'material-community' }} title={t('settings.item.darkMode')} showSwitch={true} switchValue={theme === 'dark'} onSwitchChange={handleDarkModeToggle} showArrow={false}/>
            <SettingItem icon={{ name: 'translate', type: 'material-community' }} title={t('settings.item.language')} subtitle={getLanguageName(i18n.language)} onPress={handleLanguageChange}/>
          </Section>

          <Section title={t('settings.sections.general')}>
            <SettingItem icon={{ name: 'cached', type: 'material-community' }} title={t('settings.item.clearCache')} onPress={handleClearCache}/>
            <SettingItem icon={{ name: 'storage', type: 'material-community' }} title={t('settings.item.storage')} onPress={() => navigation.navigate('Storage')}/>
            <SettingItem icon={{ name: 'wifi', type: 'material-community' }} title={t('settings.item.dataMode')} onPress={() => navigation.navigate('DataMode')}/>
          </Section>

          <Section title={t('settings.sections.support')}>
            <SettingItem icon={{ name: 'help-circle', type: 'material-community' }} title={t('settings.item.helpCenter')} onPress={() => navigation.navigate('HelpCenter')}/>
            <SettingItem icon={{ name: 'email', type: 'material-community' }} title={t('settings.item.contactSupport')} onPress={handleContactSupport}/>
            <SettingItem icon={{ name: 'star', type: 'material-community' }} title={t('settings.item.rateApp')} onPress={handleRateApp}/>
          </Section>

          <Section title={t('settings.sections.about')}>
            <SettingItem icon={{ name: 'information', type: 'material-community' }} title={t('settings.item.aboutTitle')} subtitle={t('settings.item.version', { version: appVersion })} onPress={() => navigation.navigate('About')}/>
            <SettingItem icon={{ name: 'shield-account', type: 'material-community' }} title={t('settings.item.privacyPolicy')} onPress={handlePrivacyPolicy}/>
            <SettingItem icon={{ name: 'file-document', type: 'material-community' }} title={t('settings.item.termsOfService')} onPress={handleTermsOfService}/>
          </Section>

          {__DEV__ && (
            <Section title={t('settings.sections.developer')}>
              <SettingItem icon={{ name: 'bug', type: 'material-community' }} title={t('settings.item.devTools')} onPress={() => Alert.alert(t('settings.alerts.informationTitle'), t('settings.alerts.featureComingSoon'))}/>
            </Section>
          )}

          <View style={styles.versionContainer}>
            <Text style={[styles.versionText, { color: currentTheme.textColor }]}>{t('settings.footer.appVersion', { version: appVersion })}</Text>
            <Text style={[styles.copyrightText, { color: currentTheme.textColor }]}>{t('settings.footer.copyright')}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: currentTheme.backgroundColor },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 25, backgroundColor: currentTheme.headerColor, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  backButton: { padding: 8, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: currentTheme.headerTextColor },
  headerPlaceholder: { width: 40 },
  scrollView: { flex: 1 },
  section: { marginTop: 20, marginHorizontal: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: currentTheme.textColor, opacity: 0.7, marginBottom: 10, marginLeft: 5 },
  sectionContent: { backgroundColor: currentTheme.cardBackground, borderRadius: 12, overflow: 'hidden' },
  settingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: currentTheme.borderColor },
  settingLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingIcon: { marginRight: 15 },
  settingTextContainer: { flex: 1 },
  settingTitle: { fontSize: 16, fontWeight: '600', color: currentTheme.textColor, marginBottom: 2 },
  settingSubtitle: { fontSize: 14, color: currentTheme.textColor, opacity: 0.7 },
  settingRight: { flexDirection: 'row', alignItems: 'center' },
  versionContainer: { alignItems: 'center', paddingVertical: 30, paddingHorizontal: 20 },
  versionText: { fontSize: 14, color: currentTheme.textColor, opacity: 0.7, marginBottom: 5 },
  copyrightText: { fontSize: 12, color: currentTheme.textColor, opacity: 0.5 },
});

export default SettingsScreen;