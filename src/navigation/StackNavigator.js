import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import VideoScreen from '../VideoScreen';


const Stack = createNativeStackNavigator();
export default function StackNavigator() {
return (
<Stack.Navigator initialRouteName='Video'>
<Stack.Screen name="Video" component={VideoScreen} options={{ headerShown: false }} />
</Stack.Navigator>
);
}