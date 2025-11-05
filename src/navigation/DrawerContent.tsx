import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { DrawerContentScrollView, DrawerItem, DrawerItemList } from '@react-navigation/drawer';
import { Icon } from '@rneui/base';
import { Avatar } from '@rneui/themed';
import { useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { auth } from '../utils/mockFirebase';

const DrawerContent = (props: DrawerContentComponentProps) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [user, setUser] = useState<any>(null); 
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return unsubscribe; 
  }, []);

  return (
    <View style={{ flex: 1, paddingLeft: '9%', borderTopRightRadius: 150, }}>
      <DrawerContentScrollView {...props} >
        <View>
          <View style={{ paddingLeft: 10, paddingTop: 10, marginBottom: 20 }}>
            {user ? ( 
              <>
                <Avatar
                  size={100}
                  rounded
                  source={{ uri: user.photoURL || "https://randomuser.me/api/portraits/men/36.jpg" }} 
                />
                <Text style={{ marginTop: 10, color: currentTheme.textColor }}>{user.displayName || user.email}</Text>
              </>
            ) : ( 
              <>
                <Avatar
                  size={100}
                  rounded
                  source={{ uri: "https://randomuser.me/api/portraits/men/36.jpg" }} 
                />
                <Text style={{ marginTop: 10, color: currentTheme.textColor }}>Invité</Text>
                <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
                  <Text style={{ color: BootstrapColors.primary, marginTop: 5 }}>Se connecter</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                  <Text style={{ color: BootstrapColors.primary, marginTop: 5 }}>S'inscrire</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          <DrawerItemList {...props} />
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
              label="Déconnexion"
              onPress={() => {
                auth.signOut();
                router.replace('/(auth)/login');
              }}
              labelStyle={{ color: currentTheme.textColor }}
              style={{ borderBottomWidth: 2, borderBottomColor: currentTheme.borderColor }}
            />
          )}
        </View>
      </DrawerContentScrollView>
    </View>
  );
};

export default DrawerContent;