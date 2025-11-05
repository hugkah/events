import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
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

const Stack = createStackNavigator();

const MainStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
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
    </Stack.Navigator>
  );
};

export default MainStack;
