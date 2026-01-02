import React, { useContext } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, Text } from 'react-native'; // Assuming View and Text might be used in DrawerContent or other components, though not directly in Drawernavigation function itself
import { Icon } from '@rneui/base';

import DrawerContent from './DrawerContent';

import MainStack from './MainStack';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';
import { useTranslation } from 'react-i18next';

const Drawer = createDrawerNavigator();

function Drawernavigation() {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const { t } = useTranslation();

  return (
    <Drawer.Navigator 
      id="MainDrawer"
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{ 
        headerShown: false,
        drawerStyle: {
          backgroundColor: currentTheme.backgroundColor,
          borderTopEndRadius: 130,
          borderBottomEndRadius: 130,
          width: '65%'
        },
        drawerActiveTintColor: currentTheme.bottomTabIconActiveColor,
        drawerInactiveTintColor: currentTheme.textColor,
      }} 
    >
      <Drawer.Screen  
        name="Home"  
        component={MainStack} 
        options={{ 
          title: t('drawer.home'),
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="home"
              color={color}
              size={size}
              type="feather"
            />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

export default Drawernavigation;