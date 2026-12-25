import {
  Alert,
  Platform,
} from "react-native";

import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

export async function registerForPushNotifications() {
  try {
    if (!Device.isDevice) {
      console.log(
        "Push notifications require a physical phone."
      );

      return null;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(
        "default",
        {
          name: "CSSD Notifications",
          importance:
            Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          sound: "default",
          lockscreenVisibility:
            Notifications.AndroidNotificationVisibility.PUBLIC,
        }
      );
    }

    const currentPermissions =
      await Notifications.getPermissionsAsync();

    let finalStatus = currentPermissions.status;

    if (finalStatus !== "granted") {
      const requestedPermissions =
        await Notifications.requestPermissionsAsync();

      finalStatus = requestedPermissions.status;
    }

    if (finalStatus !== "granted") {
      Alert.alert(
        "Notifications disabled",
        "Please allow notifications so the CSSD system can notify you when requests change."
      );

      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      throw new Error(
        "Expo project ID was not found in app.json."
      );
    }

    const tokenResult =
      await Notifications.getExpoPushTokenAsync({
        projectId,
      });

    console.log(
      "Expo Push Token:",
      tokenResult.data
    );

    return tokenResult.data;
  } catch (error) {
    console.error(
      "Push notification registration error:",
      error
    );

    return null;
  }
}