import React, { useContext } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import SettingsScreen from '../view/SettingsScreen';
import { View, Text } from 'react-native';
import { Icon } from '@rneui/base';

import DrawerContent from './DrawerContent';
import ProfileScreen from '../view/ProfileScreen';
import ContactScreen from '../view/ContactScreen';
import NotificationScreen from '../view/NotificationScreen';
import MainStack from './MainStack';
import MyTicketsScreen from '../view/MyTicketsScreen';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

const Drawer = createDrawerNavigator();

function Drawernavigation() {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  return (
    <Drawer.Navigator 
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
      <Drawer.Screen 
        name="MyTickets" 
        component={MyTicketsScreen}  
        options={{ 
          title: 'Mes Tickets',
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="ticket"
              color={color}
              size={size}
              type="material-community"
            />
          ),
        }}
      />
      
      <Drawer.Screen 
        name="profile" 
        component={ProfileScreen}  
        options={{ 
          title: 'Profile',
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="user"
              color={color}
              size={size}
              type="feather"
            />
          ),
        }}
      />
      <Drawer.Screen 
        name="setting" 
        component={SettingsScreen}  
        options={{ 
          title: 'Paramètre',
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="settings"
              color={color}
              size={size}
              type="feather"
            />
          ),
        }}
      />
      <Drawer.Screen 
        name="notification" 
        component={NotificationScreen}  
        options={{ 
          title: 'Notifications',
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="bell"
              color={color}
              size={size}
              type="feather"
            />
          ),
        }}
      />
      <Drawer.Screen 
        name="contact" 
        component={ContactScreen}  
        options={{ 
          title: 'Nous-contactez',
          drawerIcon: ({ color, size, focused }) => (
            <Icon
              name="message-circle"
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