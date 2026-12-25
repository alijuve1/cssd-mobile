import React, { useEffect, useRef } from "react";

import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";

import {
  createNativeStackNavigator,
} from "@react-navigation/native-stack";

import * as Notifications from "expo-notifications";

import LoginScreen from "./LoginScreen";
import InstrumentListScreen from "./InstrumentListScreen";
import CreateRequestScreen from "./CreateRequestScreen";
import RequestDetailsScreen from "./RequestDetailsScreen";
import NotificationsScreen from "./NotificationsScreen";

import {
  getCurrentUserProfile,
  setPendingNotificationData,
} from "./sessionStore";

const Stack = createNativeStackNavigator();

export const navigationRef = createNavigationContainerRef();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function App() {
  const notificationReceivedListener = useRef(null);
  const notificationResponseListener = useRef(null);

  const openNotification = (data) => {
    if (!data) {
      return;
    }

    const userProfile = getCurrentUserProfile();

    if (!userProfile || !navigationRef.isReady()) {
      setPendingNotificationData(data);
      return;
    }

    const requestType =
      data.request_type ?? data.requestType;

    const requestId = Number(
      data.request_id ??
      data.requestId ??
      data.instrument_id ??
      data.instrumentId
    );

    if (
      (requestType === "hospital" || requestType === "phcc") &&
      requestId > 0
    ) {
      navigationRef.navigate("RequestDetails", {
        userProfile,
        requestType,
        requestId,
        phccCenterId: Number(
          data.phcc_center_id ??
          data.phccCenterId ??
          0
        ) || null,
        clinicNumber:
          data.clinic_number ??
          data.clinicNumber ??
          null,
      });

      return;
    }

    navigationRef.navigate("Notifications", {
      userProfile,
    });
  };

  useEffect(() => {
    notificationReceivedListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log("Notification received:", notification);
      });

    notificationResponseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification opened:", response);

        openNotification(
          response.notification.request.content.data
        );
      });

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          openNotification(
            response.notification.request.content.data
          );
        }
      })
      .catch((error) => {
        console.log(
          "Could not read last notification:",
          error?.message || error
        );
      });

    return () => {
      if (notificationReceivedListener.current) {
        notificationReceivedListener.current.remove();
      }

      if (notificationResponseListener.current) {
        notificationResponseListener.current.remove();
      }
    };
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: {
            backgroundColor: "#1565c0",
          },
          headerTintColor: "#ffffff",
          headerTitleStyle: {
            fontWeight: "800",
          },
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{
            title: "CSSD Portal",
          }}
        />

        <Stack.Screen
          name="Requests"
          component={InstrumentListScreen}
          options={{
            title: "Requests",
            headerBackVisible: false,
          }}
        />

        <Stack.Screen
          name="CreateRequest"
          component={CreateRequestScreen}
          options={{
            title: "New Request",
          }}
        />

        <Stack.Screen
          name="RequestDetails"
          component={RequestDetailsScreen}
          options={{
            title: "Request Details",
          }}
        />

        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{
            title: "Notifications",
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}