import React, { useState, useEffect } from 'react';
import { TouchableOpacity, View, StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon } from '@rneui/base';
import { BootstrapColors } from '../constant/couleur';

import HomeScreen from '../view/HomeScreen';
import SettingsScreen from '../view/SettingsScreen';
import Sliders from '../view/Slider';
import CreateEventScreen from '../view/EventFormScreen';

import MyEventsScreen from '../view/MyEventsScreen';
import FavoritesScreen from '../view/FavoritesScreen';

import AllEventsScreen from '../view/AllEventsScreen';

import { Keyboard } from 'react-native';

const Tab = createBottomTabNavigator();

import type { GestureResponderEvent } from 'react-native';

type CustomBarButtonProps = {
  children: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
};

const CustomBarButton = ({ children, onPress }: CustomBarButtonProps) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.buttonContainer}>
      <View style={styles.touchable}>
        {children}
      </View>
    </TouchableOpacity>
  );
};

const TabBottom = () => {
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      }
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  return (
    <Tab.Navigator 
      initialRouteName="Home" 
      screenOptions={{
        tabBarStyle: {
          display: isKeyboardVisible ? 'none' : 'flex',
          position: 'absolute',
          height: 60, 
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          backgroundColor: BootstrapColors.primary,
          ...styles.shadow,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Icon
              name="home"
              containerStyle={styles.iconContainer}
              color={focused ? BootstrapColors.light : BootstrapColors.info}
              size={size}
              type="font-awesome"
            />
          ),
          tabBarLabel: () => null,
          headerShown: false,
        }}
      />

      <Tab.Screen
        name="Event"
        component={AllEventsScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Icon
              name="calendar"
              containerStyle={styles.iconContainer}
              color={focused ? BootstrapColors.light : BootstrapColors.info}
              size={size}
              type="font-awesome"
            />
          ),
          tabBarLabel: () => null,
          headerShown: false,
        }}
      />

      <Tab.Screen
        name="Create Event"
        component={CreateEventScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon
              name="plus-square"
              containerStyle={styles.iconContainer}
              color={BootstrapColors.light}
              size={size}
              type="font-awesome-5"
            />
          ),
          tabBarButton: (props) => <CustomBarButton {...props} />,
          tabBarLabel: () => null,
          headerShown: false,
          headerTitle: "Créer un événement",
        }}
      />

      <Tab.Screen
        name="My event"
        component={MyEventsScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Icon
              name="list"
              containerStyle={styles.iconContainer}
              color={focused ? BootstrapColors.light : BootstrapColors.info}
              size={size}
              type="font-awesome"
            />
          ),
          tabBarLabel: () => null,
          headerShown: false,
        }}
      />

      <Tab.Screen
        name="Favoris"
        component={FavoritesScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Icon
              name="users"
              containerStyle={styles.iconContainer}
              color={focused ? BootstrapColors.light : BootstrapColors.info}
              size={size}
              type="font-awesome"
            />
          ),
          tabBarLabel: () => null,
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    top: -25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchable: {
    width: 60,
    height: 60,
    borderRadius: 35,
    backgroundColor: BootstrapColors.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 30,
    justifyContent: 'center',
    
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    
  },
});

export default TabBottom;