import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import HomeScreen    from './src/screens/HomeScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ReportScreen  from './src/screens/ReportScreen';

import { RootStackParamList } from './src/navigation/types';
import { registerForPushNotifications } from './src/utils/notifications';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  useEffect(() => {
    registerForPushNotifications().catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home"    component={HomeScreen} />
          <Stack.Screen
            name="History"
            component={HistoryScreen}
            options={({ route }) => ({
              headerShown: true,
              headerStyle: { backgroundColor: '#2d6a4f' },
              headerTintColor: 'white',
              headerTitleStyle: { fontWeight: '700' },
              title: `Historial · ${route.params.lamina.lamina_id}`,
            })}
          />
          <Stack.Screen
            name="Report"
            component={ReportScreen}
            options={({ route }) => ({
              headerShown: true,
              headerStyle: { backgroundColor: '#2d6a4f' },
              headerTintColor: 'white',
              headerTitleStyle: { fontWeight: '700' },
              title: `Reporte · ${route.params.lamina.lamina_id}`,
            })}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
