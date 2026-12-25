import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  useIsFocused,
} from "@react-navigation/native";

import {
  API_BASE,
  apiRequest,
} from "./apiConfig";

import {
  getPhccWorkContext,
} from "./sessionStore";


const formatDate = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(
    String(value).replace(
      " ",
      "T"
    )
  );

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return value;
  }

  return date.toLocaleString();
};


const requestTypeLabel = (
  requestType
) => {
  if (
    requestType === "hospital"
  ) {
    return "HOSPITAL";
  }

  if (
    requestType === "phcc"
  ) {
    return "PHCC";
  }

  return "NOTIFICATION";
};


export default function NotificationsScreen({
  route,
  navigation,
}) {
  const userProfile =
    route.params?.userProfile;

  const isFocused =
    useIsFocused();

  const [
    notifications,
    setNotifications,
  ] = useState([]);

  const [
    unreadCount,
    setUnreadCount,
  ] = useState(0);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);


  /*
  |--------------------------------------------------------------------------
  | Load notifications
  |--------------------------------------------------------------------------
  */

  const loadNotifications =
    useCallback(
      async (
        quiet = false
      ) => {
        if (
          !userProfile?.user_id
        ) {
          return;
        }

        if (!quiet) {
          setLoading(true);
        }

        try {
          const response =
            await apiRequest(
              `${API_BASE}/get_mobile_notifications.php`,
              {
                method: "POST",

                body:
                  JSON.stringify(
                    {
                      user_id:
                        userProfile.user_id,

                      limit: 100,
                    }
                  ),
              }
            );

          const allNotifications =
            response.notifications || [];

          const isPhccUser =
            Number(userProfile?.role_id) === 3 &&
            String(
              userProfile?.department_name || ""
            ).toLowerCase().includes("phcc");

          const savedContext =
            isPhccUser
              ? getPhccWorkContext()
              : null;

          const visibleNotifications =
            isPhccUser &&
            savedContext?.center_id &&
            savedContext?.clinic_number
              ? allNotifications.filter(
                  (notification) =>
                    notification.request_type !== "phcc" ||
                    (
                      Number(notification.phcc_center_id) ===
                        Number(savedContext.center_id) &&
                      String(notification.clinic_number || "").trim().toLowerCase() ===
                        String(savedContext.clinic_number || "").trim().toLowerCase()
                    )
                )
              : isPhccUser
                ? allNotifications.filter(
                    (notification) =>
                      notification.request_type !== "phcc"
                  )
                : allNotifications;

          setNotifications(
            visibleNotifications
          );

          setUnreadCount(
            visibleNotifications.filter(
              (notification) =>
                String(
                  notification.notification_status
                ).toLowerCase() === "unread"
            ).length
          );
        } catch (error) {
          if (!quiet) {
            Alert.alert(
              "Could Not Load Notifications",
              error.message
            );
          }
        } finally {
          if (!quiet) {
            setLoading(false);
          }

          setRefreshing(false);
        }
      },
      [
        userProfile?.user_id,
        userProfile?.role_id,
        userProfile?.department_name,
      ]
    );


  /*
  |--------------------------------------------------------------------------
  | Load when screen opens
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    loadNotifications();

    const refreshTimer =
      setInterval(
        () =>
          loadNotifications(
            true
          ),
        10000
      );

    return () =>
      clearInterval(
        refreshTimer
      );
  }, [
    isFocused,
    loadNotifications,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Pull to refresh
  |--------------------------------------------------------------------------
  */

  const refreshNotifications =
    () => {
      setRefreshing(true);

      loadNotifications(
        true
      );
    };


  /*
  |--------------------------------------------------------------------------
  | Open notification
  |--------------------------------------------------------------------------
  */

  const openNotification = async (item) => {
    const notificationId = Number(
      item?.notification_id
    );

    const requestType =
      item?.request_type;

    const requestId = Number(
      item?.request_id ??
      item?.instrument_id
    );

    if (
      notificationId > 0 &&
      String(
        item?.notification_status
      ).toLowerCase() === "unread"
    ) {
      try {
        await apiRequest(
          `${API_BASE}/mark_mobile_notification_read.php`,
          {
            method: "POST",

            body: JSON.stringify({
              notification_id:
                notificationId,

              user_id:
                userProfile.user_id,
            }),
          }
        );

        setNotifications(
          (currentNotifications) =>
            currentNotifications.map(
              (notification) =>
                Number(
                  notification.notification_id
                ) === notificationId
                  ? {
                      ...notification,

                      notification_status:
                        "read",
                    }
                  : notification
            )
        );

        setUnreadCount(
          (currentCount) =>
            Math.max(
              0,
              currentCount - 1
            )
        );
      } catch (error) {
        console.log(
          "Could not mark notification as read:",
          error?.message || error
        );
      }
    }
        if (
      (
        requestType === "hospital" ||
        requestType === "phcc"
      ) &&
      requestId > 0
    ) {
      navigation.navigate(
        "RequestDetails",
        {
          userProfile,
          requestType,
          requestId,
          phccCenterId:
            item?.phcc_center_id
              ? Number(item.phcc_center_id)
              : null,
          clinicNumber:
            item?.clinic_number ?? null,
        }
      );

      return;
    }

    Alert.alert(
      "Notification",
      item?.message ||
        "No request details are available."
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Render notification
  |--------------------------------------------------------------------------
  */

  const renderNotification = ({
    item,
  }) => {
    const isUnread =
      String(
        item.notification_status
      ).toLowerCase() ===
      "unread";

    return (
      <TouchableOpacity
        style={[
          styles.notificationCard,

          isUnread &&
            styles.unreadCard,
        ]}
        activeOpacity={0.75}
        onPress={() =>
          openNotification(item)
        }
      >
        <View
          style={
            styles.cardTopRow
          }
        >
          <Text
            style={[
              styles.typeBadge,

              item.request_type ===
                "phcc" &&
                styles.phccBadge,
            ]}
          >
            {requestTypeLabel(
              item.request_type
            )}
          </Text>

          {isUnread && (
            <View
              style={
                styles.unreadBadge
              }
            >
              <Text
                style={
                  styles.unreadBadgeText
                }
              >
                NEW
              </Text>
            </View>
          )}
        </View>

        <Text
          style={
            styles.message
          }
        >
          {item.message}
        </Text>

        {item.request_id && (
          <Text
            style={
              styles.requestNumber
            }
          >
            Request #
            {item.request_id}
          </Text>
        )}

        <Text
          style={
            styles.dateText
          }
        >
          {formatDate(
            item.sent_at
          )}
        </Text>
      </TouchableOpacity>
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Missing user information
  |--------------------------------------------------------------------------
  */

  if (
    !userProfile?.user_id
  ) {
    return (
      <View
        style={
          styles.center
        }
      >
        <Text
          style={
            styles.errorText
          }
        >
          User information is missing.
        </Text>

        <TouchableOpacity
          style={
            styles.loginButton
          }
          onPress={() =>
            navigation.replace(
              "Login"
            )
          }
        >
          <Text
            style={
              styles.loginButtonText
            }
          >
            Return to Login
          </Text>
        </TouchableOpacity>
      </View>
    );
  }


  return (
    <View
      style={
        styles.container
      }
    >
      <View
        style={
          styles.summaryCard
        }
      >
        <View>
          <Text
            style={
              styles.summaryTitle
            }
          >
            Notifications
          </Text>

          <Text
            style={
              styles.summarySubtitle
            }
          >
            {userProfile.full_name}
          </Text>
        </View>

        <View
          style={
            styles.countCircle
          }
        >
          <Text
            style={
              styles.countNumber
            }
          >
            {unreadCount}
          </Text>

          <Text
            style={
              styles.countLabel
            }
          >
            unread
          </Text>
        </View>
      </View>
            {loading ? (
        <View
          style={
            styles.center
          }
        >
          <ActivityIndicator
            size="large"
            color="#1565c0"
          />

          <Text
            style={
              styles.loadingText
            }
          >
            Loading notifications...
          </Text>
        </View>
      ) : (
        <FlatList
          data={
            notifications
          }

          keyExtractor={(
            item
          ) =>
            String(
              item.notification_id
            )
          }

          renderItem={
            renderNotification
          }

          contentContainerStyle={
            notifications.length ===
            0
              ? styles.emptyList
              : styles.list
          }

          refreshControl={
            <RefreshControl
              refreshing={
                refreshing
              }
              onRefresh={
                refreshNotifications
              }
            />
          }

          ListEmptyComponent={
            <View
              style={
                styles.emptyBox
              }
            >
              <Text
                style={
                  styles.emptyIcon
                }
              >
                🔔
              </Text>

              <Text
                style={
                  styles.emptyTitle
                }
              >
                No notifications
              </Text>

              <Text
                style={
                  styles.emptyDescription
                }
              >
                New request and ready-for-collection notifications will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}


const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#f3f6fa",
    },

    summaryCard: {
      backgroundColor:
        "#ffffff",
      margin: 12,
      padding: 16,
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      borderWidth: 1,
      borderColor:
        "#e4e7ec",
    },

    summaryTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: "#123a63",
    },

    summarySubtitle: {
      color: "#667085",
      marginTop: 3,
    },

    countCircle: {
      minWidth: 62,
      minHeight: 62,
      borderRadius: 31,
      backgroundColor:
        "#e3f2fd",
      alignItems: "center",
      justifyContent:
        "center",
      paddingHorizontal: 8,
    },

    countNumber: {
      color: "#1565c0",
      fontWeight: "900",
      fontSize: 20,
    },

    countLabel: {
      color: "#1565c0",
      fontSize: 10,
      fontWeight: "700",
    },

    list: {
      paddingHorizontal: 12,
      paddingBottom: 30,
    },

    notificationCard: {
      backgroundColor:
        "#ffffff",
      borderRadius: 12,
      padding: 15,
      marginBottom: 10,
      borderWidth: 1,
      borderColor:
        "#e4e7ec",
    },

    unreadCard: {
      backgroundColor:
        "#eef6ff",
      borderColor:
        "#1565c0",
      borderLeftWidth: 5,
    },

    cardTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      marginBottom: 10,
    },

    typeBadge: {
      alignSelf:
        "flex-start",
      color: "#ffffff",
      backgroundColor:
        "#1565c0",
      fontSize: 10,
      fontWeight: "900",
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 5,
    },

    phccBadge: {
      backgroundColor:
        "#2e7d32",
    },

    unreadBadge: {
      backgroundColor:
        "#c62828",
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },

    unreadBadgeText: {
      color: "#ffffff",
      fontSize: 9,
      fontWeight: "900",
    },
        message: {
      color: "#1d2939",
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "600",
    },

    requestNumber: {
      color: "#475467",
      marginTop: 9,
      fontWeight: "700",
      fontSize: 12,
    },

    dateText: {
      color: "#98a2b3",
      fontSize: 11,
      marginTop: 8,
    },

    center: {
      flex: 1,
      alignItems: "center",
      justifyContent:
        "center",
      padding: 25,
    },

    loadingText: {
      marginTop: 12,
      color: "#667085",
    },

    emptyList: {
      flexGrow: 1,
      justifyContent:
        "center",
      padding: 25,
    },

    emptyBox: {
      alignItems: "center",
      backgroundColor:
        "#ffffff",
      padding: 28,
      borderRadius: 14,
      borderWidth: 1,
      borderColor:
        "#e4e7ec",
    },

    emptyIcon: {
      fontSize: 42,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: "#123a63",
      marginTop: 10,
    },

    emptyDescription: {
      textAlign: "center",
      color: "#667085",
      lineHeight: 20,
      marginTop: 7,
    },

    errorText: {
      color: "#c62828",
      fontWeight: "700",
      marginBottom: 15,
    },

    loginButton: {
      backgroundColor:
        "#1565c0",
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: 8,
    },

    loginButtonText: {
      color: "#ffffff",
      fontWeight: "800",
    },
  });