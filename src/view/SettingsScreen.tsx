import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  SafeAreaView,
  Linking,
} from 'react-native';
import { Icon } from '@rneui/base';
import { BootstrapColors } from '../constant/couleur';
import { auth } from '../utils/mockFirebase';

import * as Notifications from 'expo-notifications';
import * as Localization from 'expo-localization';
import { useRouter } from 'expo-router';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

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
  const { theme, toggleTheme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);

  const [user, setUser] = useState<any>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [language, setLanguage] = useState('fr');
  const [appVersion] = useState('1.0.0');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
    });
    loadUserPreferences();
    return unsubscribe;
  }, []);

  const loadUserPreferences = async () => {
    try {
      const notificationsPermission = await Notifications.getPermissionsAsync();
      setNotificationsEnabled(notificationsPermission.granted);
      const locales = Localization.getLocales();
      const deviceLanguage = locales.length > 0 ? locales[0].languageCode : 'fr';
      setLanguage(deviceLanguage || 'fr');
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const handleNotificationToggle = async (value: boolean) => {
    setNotificationsEnabled(value);
    if (value) {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Les notifications sont nécessaires pour recevoir les mises à jour importantes.');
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
    Alert.alert('Changer la langue', 'Sélectionnez votre langue préférée', [
      { text: 'Français', onPress: () => setLanguage('fr') },
      { text: 'English', onPress: () => setLanguage('en') },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const handleSignOut = () => {
    Alert.alert('Déconnexion', 'Êtes-vous sûr de vouloir vous déconnecter?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnexion', style: 'destructive', onPress: () => auth.signOut() },
    ]);
  };

  const handleClearCache = () => {
    Alert.alert('Effacer le cache', 'Cette action supprimera les données temporaires. Voulez-vous continuer?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Effacer', style: 'destructive', onPress: () => Alert.alert('Succès', 'Cache effacé avec succès') },
    ]);
  };

  const handleContactSupport = () => Linking.openURL('mailto:support@yourapp.com');
  const handleRateApp = () => Linking.openURL('https://play.google.com/store/apps/details?id=com.yourapp');
  const handlePrivacyPolicy = () => Linking.openURL('https://yourapp.com/privacy');
  const handleTermsOfService = () => Linking.openURL('https://yourapp.com/terms');

  const getLanguageName = (code: string) => ({ fr: 'Français', en: 'English', es: 'Español' }[code] || code);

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
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paramètres</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Section title="Compte">
          <SettingItem icon={{ name: 'account', type: 'material-community' }} title="Profil" subtitle="Gérer votre profil public" onPress={() => navigation.navigate('Profile')}/>
          {user ? (
            <SettingItem icon={{ name: 'logout', type: 'material-community' }} title="Déconnexion" onPress={handleSignOut} color={BootstrapColors.danger} showArrow={false}/>
          ) : (
            <SettingItem icon={{ name: 'login', type: 'material-community' }} title="Connexion" onPress={() => router.replace('/(auth)/login')} color={BootstrapColors.primary}/>
          )}
        </Section>

        <Section title="Notifications">
          <SettingItem icon={{ name: 'bell', type: 'material-community' }} title="Notifications push" showSwitch={true} switchValue={notificationsEnabled} onSwitchChange={handleNotificationToggle} showArrow={false}/>
          <SettingItem icon={{ name: 'email', type: 'material-community' }} title="Notifications par email" showSwitch={true} switchValue={emailNotifications} onSwitchChange={handleEmailNotificationsToggle} showArrow={false}/>
        </Section>

        <Section title="Apparence">
          <SettingItem icon={{ name: 'theme-light-dark', type: 'material-community' }} title="Mode sombre" showSwitch={true} switchValue={theme === 'dark'} onSwitchChange={handleDarkModeToggle} showArrow={false}/>
          <SettingItem icon={{ name: 'translate', type: 'material-community' }} title="Langue" subtitle={getLanguageName(language)} onPress={handleLanguageChange}/>
        </Section>

        <Section title="Général">
          <SettingItem icon={{ name: 'cached', type: 'material-community' }} title="Effacer le cache" onPress={handleClearCache}/>
          <SettingItem icon={{ name: 'storage', type: 'material-community' }} title="Stockage" onPress={() => navigation.navigate('Storage')}/>
          <SettingItem icon={{ name: 'wifi', type: 'material-community' }} title="Mode données" onPress={() => navigation.navigate('DataMode')}/>
        </Section>

        <Section title="Support">
          <SettingItem icon={{ name: 'help-circle', type: 'material-community' }} title="Centre d'aide" onPress={() => navigation.navigate('HelpCenter')}/>
          <SettingItem icon={{ name: 'email', type: 'material-community' }} title="Contacter le support" onPress={handleContactSupport}/>
          <SettingItem icon={{ name: 'star', type: 'material-community' }} title="Évaluer l'application" onPress={handleRateApp}/>
        </Section>

        <Section title="À propos">
          <SettingItem icon={{ name: 'information', type: 'material-community' }} title="À propos" subtitle={`Version ${appVersion}`} onPress={() => navigation.navigate('About')}/>
          <SettingItem icon={{ name: 'shield-account', type: 'material-community' }} title="Politique de confidentialité" onPress={handlePrivacyPolicy}/>
          <SettingItem icon={{ name: 'file-document', type: 'material-community' }} title="Conditions d'utilisation" onPress={handleTermsOfService}/>
        </Section>

        {__DEV__ && (
          <Section title="Développeur">
            <SettingItem icon={{ name: 'bug', type: 'material-community' }} title="Outils de développement" onPress={() => Alert.alert('Information', 'Fonctionnalité à venir')}/>
          </Section>
        )}

        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>EventApp v{appVersion}</Text>
          <Text style={styles.copyrightText}>© 2024 EventApp. Tous droits réservés.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: currentTheme.backgroundColor },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 25, backgroundColor: currentTheme.headerColor, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  backButton: { padding: 8, marginTop:20, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.2)' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: currentTheme.headerTextColor, marginTop:20 },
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