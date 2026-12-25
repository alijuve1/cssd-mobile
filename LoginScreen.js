import React, {
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  API_BASE,
  apiRequest,
} from "./apiConfig";

import {
  registerForPushNotifications,
} from "./pushNotifications";

import {
  setCurrentUserProfile,
  takePendingNotificationData,
} from "./sessionStore";

export default function LoginScreen({
  navigation,
}) {
  const [username, setUsername] =
    useState("");

  const [password, setPassword] =
    useState("");

  

  const [loading, setLoading] =
    useState(false);

  const savePushToken = async (
    userProfile
  ) => {
    try {
      console.log(
        "Starting push-token registration..."
      );

      const expoPushToken =
        await registerForPushNotifications();

      console.log(
        "Expo Push Token:",
        expoPushToken
      );

      if (!expoPushToken) {
        console.log(
          "No Expo push token was generated."
        );

        return;
      }

      const userId =
        userProfile?.user_id ??
        userProfile?.id;

      if (!userId) {
        console.log(
          "User ID was not returned by login API."
        );

        return;
      }

      const registerUrl =
        `${API_BASE}/register_push_token_mobile.php`;

      const result = await apiRequest(
        registerUrl,
        {
          method: "POST",

          body: JSON.stringify({
            user_id: Number(userId),

            expo_push_token:
              expoPushToken,

            platform: Platform.OS,
          }),
        }
      );

      console.log(
        "Push-token server result:",
        result
      );
    } catch (error) {
      console.log(
        "Could not save push token:",
        error?.message || error
      );
    }
  };

  const login = async () => {
    if (
      !username.trim() ||
      !password
    ) {
      Alert.alert(
        "Required",
        "Enter username and password."
      );

      return;
    }

    setLoading(true);

    try {
      const data = await apiRequest(
        `${API_BASE}/login_mobile.php`,
        {
          method: "POST",

          body: JSON.stringify({
            username:
              username.trim(),

            password,
          }),
        }
      );

      console.log(
        "LOGIN RESPONSE:",
        data
      );

      const userProfile =
        data?.user ?? data;

      const userId =
        userProfile?.user_id ??
        userProfile?.id;

      if (!userId) {
        throw new Error(
          "Login succeeded, but no user ID was returned."
        );
      }

      await savePushToken(
        userProfile
      );

      setCurrentUserProfile(
        userProfile
      );

      const pendingData =
        takePendingNotificationData();

      navigation.replace(
        "Requests",
        {
          userProfile,
        }
      );

      if (pendingData) {
        const requestType =
          pendingData.request_type ??
          pendingData.requestType;

        const requestId = Number(
          pendingData.request_id ??
          pendingData.requestId ??
          pendingData.instrument_id ??
          pendingData.instrumentId
        );

        if (
          (
            requestType ===
              "hospital" ||
            requestType ===
              "phcc"
          ) &&
          requestId > 0
        ) {
          setTimeout(() => {
            navigation.navigate(
              "RequestDetails",
              {
                userProfile,
                requestType,
                requestId,
              }
            );
          }, 250);
        }
      }
    } catch (error) {
      console.log(
        "LOGIN ERROR:",
        error?.message || error
      );

      Alert.alert(
        "Login failed",
        error?.message ||
          "Could not log in."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }
    >
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.title}>
            CSSD Tracking
          </Text>

          <Text style={styles.subtitle}>
            Hospital and PHCC requests
          </Text>

          <Text style={styles.label}>
            Username
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter username"
            placeholderTextColor="#98a2b3"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            value={username}
            onChangeText={setUsername}
            editable={!loading}
          />

          <Text style={styles.label}>
            Password
          </Text>

          <TextInput
          style={styles.input}
          placeholder="Enter password"
          placeholderTextColor="#98a2b3"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={true}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={login}
          />

          <TouchableOpacity
            style={[
              styles.button,

              loading &&
                styles.disabledButton,
            ]}
            onPress={login}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator
                color="#ffffff"
              />
            ) : (
              <Text
                style={
                  styles.buttonText
                }
              >
                Login
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        "#f3f6fa",
    },

    scrollContent: {
      flexGrow: 1,

      justifyContent:
        "center",

      padding: 22,
    },

    card: {
      backgroundColor:
        "#ffffff",

      borderRadius: 14,

      padding: 22,

      elevation: 4,
    },

    title: {
      fontSize: 28,

      fontWeight: "800",

      textAlign: "center",

      color: "#123a63",
    },

    subtitle: {
      textAlign: "center",

      color: "#667085",

      marginTop: 5,

      marginBottom: 28,
    },

    label: {
      fontSize: 13,

      fontWeight: "800",

      color: "#344054",

      marginBottom: 7,
    },

    input: {
      borderWidth: 1,

      borderColor: "#d0d5dd",

      backgroundColor:
        "#ffffff",

      color: "#101828",

      borderRadius: 9,

      paddingHorizontal: 14,

      height: 48,

      marginBottom: 14,

      fontSize: 16,
    },

    

    button: {
      height: 50,

      borderRadius: 9,

      backgroundColor:
        "#1565c0",

      justifyContent:
        "center",

      alignItems: "center",
    },

    disabledButton: {
      opacity: 0.7,
    },

    buttonText: {
      color: "#ffffff",

      fontWeight: "800",

      fontSize: 16,
    },
  });