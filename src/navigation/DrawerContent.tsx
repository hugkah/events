import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { Icon } from '@rneui/base';
import { Avatar } from '@rneui/themed';
import { useRouter } from 'expo-router';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { showToast } from '../utils/toast';
import { parseFullName } from '../view/ProfileScreen';
import Constants from 'expo-constants';

interface UserProfile {
  id: string;
  email: string;
  photoURL: string | null;
  created_at: string;
  firstName?: string;
  lastName?: string;
}

const DrawerContent = (props: DrawerContentComponentProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const { signOut, isSignedIn, user } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);
  const router = useRouter();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      // Navigation is now handled by the root layout.
    } catch (error: any) {
      showToast('error', t('drawer.logoutErrorTitle'), t('drawer.logoutErrorMessage'));
    } finally {
      setIsLoggingOut(false);
    }
  };

  const formattedFirstName = user?.firstName || '';
  const formattedLastName = user?.lastName || '';
  const formattedEmail = user?.email || 'Guest';

  // Ensure displayName is always a string, even if user or its properties are null/undefined
  const displayName = (formattedFirstName || formattedLastName)
    ? `${formattedFirstName} ${formattedLastName}`.trim()
    : formattedEmail;

  // Ensure userPhotoUrl is a valid string, handling potential nulls or undefineds robustly
  const userPhotoUrl = user?.photoURL
    ? `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}${user.photoURL}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0D8ABC&color=fff`;

  return (
    <View style={styles.container}>
      <Modal
        transparent={true}
        animationType="none"
        visible={isLoggingOut}
        onRequestClose={() => {}}
      >
        <View style={styles.modalBackground}>
          <ActivityIndicator size="large" color={currentTheme.textColor} />
        </View>
      </Modal>
      <DrawerContentScrollView {...props} >
        <View>
          <View style={styles.userInfoSection}>
            {user ? ( 
              <>
                                <Avatar
                                  size={100}
                                  rounded
                                  source={{ uri: userPhotoUrl }}
                                />
                                <Text style={styles.userName}>{displayName}</Text></>
            ) : ( 
              <>
                <Avatar
                  size={100}
                  rounded
                  source={{ uri: userPhotoUrl }} 
                />
                <Text style={styles.guestText}>{t('drawer.guest')}</Text>
                <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
                  <Text style={styles.loginRegisterText}>{t('drawer.login')}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                  <Text style={styles.loginRegisterText}>{t('drawer.register')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          <DrawerItem
            label={t('drawer.home')}
            onPress={() => props.navigation.navigate('Home', { screen: 'Tabs' })}
            icon={({ color, size }) => (
              <Icon
                name="home"
                color={currentTheme.textColor}
                size={size}
                type="feather"
              />
            )}
            labelStyle={{ color: currentTheme.textColor }}
          />
          <DrawerItem
            label={t('drawer.myTickets')}
            onPress={() => props.navigation.navigate('Home', { screen: 'MyTickets' })}
            icon={({ color, size }) => (
              <Icon
                name="ticket"
                color={currentTheme.textColor}
                size={size}
                type="material-community"
              />
            )}
            labelStyle={{ color: currentTheme.textColor }}
          />
          <DrawerItem
            label={t('drawer.profile')}
            onPress={() => props.navigation.navigate('Home', { screen: 'profile' })}
            icon={({ color, size }) => (
              <Icon
                name="user"
                color={currentTheme.textColor}
                size={size}
                type="feather"
              />
            )}
            labelStyle={{ color: currentTheme.textColor }}
          />
          <DrawerItem
            label={t('drawer.settings')}
            onPress={() => props.navigation.navigate('Home', { screen: 'setting' })}
            icon={({ color, size }) => (
              <Icon
                name="settings"
                color={currentTheme.textColor}
                size={size}
                type="feather"
              />
            )}
            labelStyle={{ color: currentTheme.textColor }}
          />

          <DrawerItem
            label={t('drawer.contact')}
            onPress={() => props.navigation.navigate('Home', { screen: 'contact' })}
            icon={({ color, size }) => (
              <Icon
                name="message-circle"
                color={currentTheme.textColor}
                size={size}
                type="feather"
              />
            )}
            labelStyle={{ color: currentTheme.textColor }}
          />
          {user && (
            <DrawerItem
              icon={({ color, size }) => (
                <Icon
                  name="log-out"
                  color={currentTheme.textColor}
                  size={size}
                  type="feather"
                />
              )}
              label={t('drawer.logout')}
              onPress={handleLogout}
              labelStyle={{ color: currentTheme.textColor }}
              style={styles.drawerItem}
            />
          )}
        </View>
      </DrawerContentScrollView>
    </View>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: { 
    flex: 1, 
    paddingLeft: '9%', 
    borderTopRightRadius: 150, 
    backgroundColor: currentTheme.backgroundColor // Ensure background for consistent styling
  },
  userInfoSection: { 
    paddingLeft: 10, 
    paddingTop: 10, 
    marginBottom: 20 
  },
  userName: { 
    marginTop: 10, 
    color: currentTheme.textColor 
  },
  guestText: { 
    marginTop: 10, 
    color: currentTheme.textColor 
  },
  loginRegisterText: { 
    color: BootstrapColors.primary, 
    marginTop: 5 
  },
  drawerItem: { 
    borderBottomWidth: 2, 
    borderBottomColor: currentTheme.borderColor 
  },
  modalBackground: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'space-around',
    backgroundColor: '#00000040'
  },
});

export default DrawerContent;