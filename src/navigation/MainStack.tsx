import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TabBottom from './TabBottom';
import DetailsEventScreen from '../view/DetailsEventScreen';
import AboutScreen from '../view/AboutScreen';
import HelpCenterScreen from '../view/HelpCenterScreen';
import StorageScreen from '../view/StorageScreen';
import DataModeScreen from '../view/DataModeScreen';
import TicketScreen from '../view/TicketScreen';
import ScannerMenuScreen from '../view/ScannerMenuScreen';
import AuthorizeUserScreen from '../view/AuthorizeUserScreen';
import EventFormScreen from '../view/EventFormScreen';
import EventStatisticsScreen from '../view/EventStatisticsScreen';
import MyTicketsScreen from '../view/MyTicketsScreen';
import MyEventsScreen from '../view/MyEventsScreen';
import ProfileScreen from '../view/ProfileScreen';
import SettingsScreen from '../view/SettingsScreen';
import NotificationScreen from '../../app/(drawer)/notifications';
import ContactScreen from '../view/ContactScreen';

const Stack = createNativeStackNavigator();

const MainStack = () => {
  return (
    <Stack.Navigator id="MainStack" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabBottom} />
      <Stack.Screen name="DetailsEvent" component={DetailsEventScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="Storage" component={StorageScreen} />
      <Stack.Screen name="DataMode" component={DataModeScreen} />
      <Stack.Screen name="Event" component={DetailsEventScreen} />
      <Stack.Screen name="Ticket" component={TicketScreen} />
      <Stack.Screen name="ScannerMenu" component={ScannerMenuScreen} />
      <Stack.Screen name="AuthorizeUser" component={AuthorizeUserScreen} />
      <Stack.Screen name="EventForm" component={EventFormScreen} />
      <Stack.Screen name="MyTickets" component={MyTicketsScreen} />
      <Stack.Screen name="MyEvents" component={MyEventsScreen} />
      <Stack.Screen name="profile" component={ProfileScreen} />
      <Stack.Screen name="setting" component={SettingsScreen} />
      <Stack.Screen name="(drawer)/notifications" component={NotificationScreen} />
      <Stack.Screen name="contact" component={ContactScreen} />
    </Stack.Navigator>
  );
};

export default MainStack;