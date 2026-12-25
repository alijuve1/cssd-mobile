import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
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
  setPhccWorkContext,
  clearPhccWorkContext,
} from "./sessionStore";


const clinicDisplay = (value) => {
  const text = String(value ?? "").trim();

  const numberAtEnd =
    text.match(/(\d+)\s*$/);

  if (numberAtEnd) {
    return numberAtEnd[1];
  }

  return text
    .replace(
      /^clinic\s*#?\s*/i,
      ""
    )
    .replace(
      /^mobile\s+clinic\s*/i,
      ""
    );
};


const detailedActionLabel = (status) => {
  return {
    Received: "➡ Next: In Washer",
    "In the Washer": "➡ Next: Packing",
    Packing: "➡ Next: In Steam",
    "In the Steam": "➡ Next: Ready",
  }[status] || null;
};


export default function InstrumentListScreen({
  route,
  navigation,
}) {
  const userProfile =
    route.params?.userProfile;

  const isPhccUser =
    Number(userProfile?.role_id) === 3 &&
    String(userProfile?.department_name || "")
      .trim()
      .toLowerCase() === "phcc";

  const savedPhccContext = getPhccWorkContext();

  const [phccCenters, setPhccCenters] = useState([]);
  const [phccContextModalVisible, setPhccContextModalVisible] = useState(false);
  const [selectedCenterId, setSelectedCenterId] = useState(
    savedPhccContext?.center_id || ""
  );
  const [selectedCenterName, setSelectedCenterName] = useState(
    savedPhccContext?.center_name || ""
  );
  const [clinicNumber, setClinicNumber] = useState(
    savedPhccContext?.clinic_number || ""
  );
  const [centerSearch, setCenterSearch] = useState(
    savedPhccContext?.center_name || ""
  );
  const [showCenterChoices, setShowCenterChoices] = useState(false);

  const isFocused =
    useIsFocused();

  const [requests, setRequests] =
    useState([]);

  const [canProcess, setCanProcess] =
    useState(false);

  const [statusFilter, setStatusFilter] =
    useState("Active");

  const [typeFilter, setTypeFilter] =
    useState("All");

  const [loading, setLoading] =
    useState(true);

  const [updating, setUpdating] =
    useState("");

  const [
    deleteModalVisible,
    setDeleteModalVisible,
  ] = useState(false);

  const [
    requestToDelete,
    setRequestToDelete,
  ] = useState(null);

  const [
    deletionReason,
    setDeletionReason,
  ] = useState("");

  const [
    deleting,
    setDeleting,
  ] = useState(false);


  /*
  |--------------------------------------------------------------------------
  | Load requests
  |--------------------------------------------------------------------------
  */

  const loadRequests = useCallback(
    async (quiet = false) => {
      if (!userProfile?.user_id) {
        return;
      }

      if (!quiet) {
        setLoading(true);
      }

      try {
        if (isPhccUser && (!selectedCenterId || !clinicNumber.trim())) {
          setRequests([]);
          setCanProcess(false);
          if (!quiet) setLoading(false);
          return;
        }

        const contextQuery = isPhccUser
          ? `&phcc_center_id=${encodeURIComponent(selectedCenterId)}&clinic_number=${encodeURIComponent(clinicNumber.trim())}`
          : "";

        const response =
          await apiRequest(
            `${API_BASE}/get_mobile_requests.php?user_id=${userProfile.user_id}${contextQuery}`
          );

        setRequests(
          response.requests || []
        );

        setCanProcess(
          Boolean(
            response.can_process
          )
        );
      } catch (error) {
        if (!quiet) {
          Alert.alert(
            "Could Not Load Requests",
            error.message
          );
        }
      } finally {
        if (!quiet) {
          setLoading(false);
        }
      }
    },
    [
      userProfile?.user_id,
      isPhccUser,
      selectedCenterId,
      clinicNumber,
    ]
  );


  /*
  |--------------------------------------------------------------------------
  | PHCC center and clinic work context
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!isPhccUser) return;

    const loadCenters = async () => {
      try {
        const response = await apiRequest(
          `${API_BASE}/get_phcc_centers_mobile.php?user_id=${userProfile.user_id}`
        );
        setPhccCenters(response.centers || []);
      } catch (error) {
        Alert.alert("PHCC Centers", error.message);
      }
    };

    loadCenters();

    if (!savedPhccContext?.center_id || !savedPhccContext?.clinic_number) {
      setPhccContextModalVisible(true);
    }
  }, [isPhccUser, userProfile?.user_id]);

  const filteredPhccCenters = phccCenters.filter((center) => {
    const query = centerSearch.trim().toLowerCase();
    return query === "" || String(center.center_name).toLowerCase().includes(query);
  });

  const selectPhccContext = () => {
    if (!selectedCenterId) {
      Alert.alert("PHCC Center Required", "Please choose a PHCC center.");
      return;
    }
    if (!clinicNumber.trim()) {
      Alert.alert("Clinic Number Required", "Please enter the clinic number.");
      return;
    }

    const context = {
      center_id: Number(selectedCenterId),
      center_name: selectedCenterName,
      clinic_number: clinicNumber.trim(),
    };
    setPhccWorkContext(context);
    setStatusFilter("Active");
    setTypeFilter("All");
    setPhccContextModalVisible(false);
  };

  /*
  |--------------------------------------------------------------------------
  | Automatic refresh
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    loadRequests();

    const refreshTimer =
      setInterval(
        () =>
          loadRequests(true),
        10000
      );

    return () =>
      clearInterval(
        refreshTimer
      );
  }, [
    isFocused,
    loadRequests,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Filter requests
  |--------------------------------------------------------------------------
  */

  const visibleRequests =
    useMemo(() => {
      return requests.filter(
        (request) => {
          let matchesStatus = false;

          if (
            statusFilter === "Active"
          ) {
            matchesStatus =
              request.status !==
                "Ready" &&
              request.status !==
                "Collected" &&
              request.status !==
                "Deleted";
          } else {
            matchesStatus =
              request.status ===
              statusFilter;
          }

          const matchesType =
            typeFilter === "All" ||
            request.request_type ===
              typeFilter.toLowerCase();

          return (
            matchesStatus &&
            matchesType
          );
        }
      );
    }, [
      requests,
      statusFilter,
      typeFilter,
    ]);


  /*
  |--------------------------------------------------------------------------
  | Move request to next status
  |--------------------------------------------------------------------------
  */

  const runStatusAction = async (request, action) => {
    const requestKey =
      `${request.request_type}-${request.request_id}-${action}`;

    setUpdating(requestKey);

    try {
      const response = await apiRequest(
        `${API_BASE}/update_mobile_request_status.php`,
        {
          method: "POST",
          body: JSON.stringify({
            user_id: userProfile.user_id,
            request_type: request.request_type,
            request_id: request.request_id,
            action,
            phcc_center_id: isPhccUser ? Number(selectedCenterId) : null,
            clinic_number: isPhccUser ? clinicNumber.trim() : null,
          }),
        }
      );

      await loadRequests(true);

      if (response.new_status === "Collected") {
        Alert.alert(
          "Collection Confirmed",
          "The handover was recorded successfully."
        );
      }
    } catch (error) {
      Alert.alert("Update Failed", error.message);
    } finally {
      setUpdating("");
    }
  };


  const handleStatusAction = (request, action) => {
    if (action === "next") {
      runStatusAction(request, action);
      return;
    }

    const isCollection = action === "collect";

    Alert.alert(
      isCollection ? "Confirm Collection" : "Quick Workflow",
      isCollection
        ? "Confirm that you physically received this request from CSSD."
        : "Skip the remaining detailed stages and mark this request Ready?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isCollection ? "Confirm Collection" : "Mark Ready",
          onPress: () => runStatusAction(request, action),
        },
      ]
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Open delete reason modal
  |--------------------------------------------------------------------------
  */

  const openDeleteModal = (
    request
  ) => {
    setRequestToDelete(
      request
    );

    setDeletionReason("");

    setDeleteModalVisible(
      true
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Close delete modal
  |--------------------------------------------------------------------------
  */

  const closeDeleteModal = () => {
    if (deleting) {
      return;
    }

    setDeleteModalVisible(
      false
    );

    setRequestToDelete(
      null
    );

    setDeletionReason("");
  };


  /*
  |--------------------------------------------------------------------------
  | Mark request as deleted
  |--------------------------------------------------------------------------
  */

  const deleteRequest =
    async () => {
      if (!requestToDelete) {
        return;
      }

      if (
        deletionReason.trim() ===
        ""
      ) {
        Alert.alert(
          "Reason Required",
          "Please enter why this request is being deleted."
        );

        return;
      }

      Alert.alert(
        "Delete Request?",
        "The request will disappear from active work lists, but the deletion evidence will remain permanently.",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Mark as Deleted",
            style: "destructive",
            onPress:
              async () => {
                setDeleting(
                  true
                );

                try {
                  await apiRequest(
                    `${API_BASE}/delete_mobile_request.php`,
                    {
                      method: "POST",

                      body:
                        JSON.stringify(
                          {
                            user_id:
                              userProfile.user_id,

                            request_type:
                              requestToDelete.request_type,

                            request_id:
                              requestToDelete.request_id,

                            deletion_reason:
                              deletionReason.trim(),
                          }
                        ),
                    }
                  );

                  setDeleteModalVisible(
                    false
                  );

                  setRequestToDelete(
                    null
                  );

                  setDeletionReason(
                    ""
                  );

                  await loadRequests(
                    true
                  );

                  Alert.alert(
                    "Request Deleted",
                    "The request was moved to the Deleted tab. Its evidence was saved."
                  );
                } catch (error) {
                  Alert.alert(
                    "Delete Failed",
                    error.message
                  );
                } finally {
                  setDeleting(
                    false
                  );
                }
              },
          },
        ]
      );
    };


  /*
  |--------------------------------------------------------------------------
  | Render one request card
  |--------------------------------------------------------------------------
  */

  const renderRequestCard = ({
    item: request,
  }) => {
    const requestKey =
      `${request.request_type}-${request.request_id}`;

    const nextAction =
      detailedActionLabel(
        request.status
      );

    const canConfirmCollection =
      !canProcess &&
      request.status === "Ready";

    const isDeleted =
      request.status ===
        "Deleted" ||
      request.is_deleted;

    return (
      <View
        style={[
          styles.card,
          request.is_urgent &&
            !isDeleted &&
            styles.urgentCard,
          isDeleted &&
            styles.deletedCard,
        ]}
      >
        <View style={styles.topRow}>
          <Text style={styles.badge}>
            {request.request_type ===
            "hospital"
              ? "HOSPITAL"
              : "PHCC"}
          </Text>

          {request.is_urgent &&
            !isDeleted && (
              <Text
                style={
                  styles.urgentBadge
                }
              >
                URGENT
              </Text>
            )}

          {isDeleted && (
            <Text
              style={
                styles.deletedBadge
              }
            >
              DELETED
            </Text>
          )}
        </View>

        <Text style={styles.title}>
          {request.title}
        </Text>

        <Text style={styles.location}>
          {request.location_name}
        </Text>

        {request.request_type ===
          "phcc" && (
          <Text style={styles.meta}>
            Clinic #
            {clinicDisplay(
              request.clinic_number
            )}
            {" · "}
            Qty{" "}
            {request.total_quantity}
          </Text>
        )}

        <View
          style={
            styles.statusBox
          }
        >
          <Text>Status</Text>

          <Text
            style={[
              styles.statusText,
              isDeleted &&
                styles.deletedStatusText,
            ]}
          >
            {request.status}
          </Text>
        </View>

        {isDeleted && (
          <View
            style={
              styles.deletionEvidence
            }
          >
            <Text
              style={
                styles.evidenceHeading
              }
            >
              Deletion Evidence
            </Text>

            <Text
              style={
                styles.evidenceText
              }
            >
              Previous status:{" "}
              {request.status_before_deletion ||
                "Unknown"}
            </Text>

            <Text
              style={
                styles.evidenceText
              }
            >
              Deleted by:{" "}
              {request.deleted_by_name ||
                "Unknown user"}
            </Text>

            <Text
              style={
                styles.evidenceText
              }
            >
              Deleted at:{" "}
              {request.deleted_at ||
                "Not available"}
            </Text>

            <Text
              style={
                styles.reasonText
              }
            >
              Reason:{" "}
              {request.deletion_reason ||
                "No reason recorded"}
            </Text>
          </View>
        )}

        {canProcess &&
          !isDeleted &&
          !["Ready", "Collected"].includes(request.status) &&
          request.status !== "In the Steam" && (
            <TouchableOpacity
              style={styles.quickReadyButton}
              onPress={() =>
                handleStatusAction(request, "ready")
              }
              disabled={
                updating === `${requestKey}-ready`
              }
            >
              {updating === `${requestKey}-ready` ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  ⚡ Mark Ready — Quick Workflow
                </Text>
              )}
            </TouchableOpacity>
          )}

        <View
          style={
            styles.actions
          }
        >
          <TouchableOpacity
            style={
              styles.secondaryButton
            }
            onPress={() =>
              navigation.navigate(
                "RequestDetails",
                {
                  userProfile,
                  requestType:
                    request.request_type,
                  requestId:
                    request.request_id,
                  phccCenterId: isPhccUser ? Number(selectedCenterId) : null,
                  clinicNumber: isPhccUser ? clinicNumber.trim() : null,
                }
              )
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              Details / PDF
            </Text>
          </TouchableOpacity>

          {canProcess &&
            nextAction &&
            !isDeleted && (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  handleStatusAction(request, "next")
                }
                disabled={
                  updating === `${requestKey}-next`
                }
              >
                {updating === `${requestKey}-next` ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {nextAction}
                  </Text>
                )}
              </TouchableOpacity>
            )}

          {canConfirmCollection &&
            !isDeleted && (
              <TouchableOpacity
                style={styles.collectionButton}
                onPress={() =>
                  handleStatusAction(request, "collect")
                }
                disabled={
                  updating === `${requestKey}-collect`
                }
              >
                {updating === `${requestKey}-collect` ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    ✅ Confirm Collection
                  </Text>
                )}
              </TouchableOpacity>
            )}
        </View>

        {canProcess &&
          !isDeleted && (
            <TouchableOpacity
              style={
                styles.deleteButton
              }
              onPress={() =>
                openDeleteModal(
                  request
                )
              }
            >
              <Text
                style={
                  styles.deleteButtonText
                }
              >
                Delete Request
              </Text>
            </TouchableOpacity>
          )}
      </View>
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Status tabs
  |--------------------------------------------------------------------------
  */

  const statusTabs =
    canProcess
      ? [
          "Active",
          "Ready",
          "Collected",
          "Deleted",
        ]
      : [
          "Active",
          "Ready",
          "Collected",
        ];


  return (
    <View
      style={
        styles.container
      }
    >
      <View style={styles.header}>
        <View
          style={
            styles.userInfo
          }
        >
          <Text
            style={styles.userName}
          >
            {userProfile?.full_name ||
              "User"}
          </Text>

          <Text
            style={styles.userRole}
          >
            {userProfile?.role_name ||
              ""}
            {" · "}
            {userProfile?.department_name ||
              ""}
          </Text>
        </View>

        <View
          style={
            styles.headerActions
          }
        >
          <TouchableOpacity
            style={
              styles.notificationButton
            }
            onPress={() =>
              navigation.navigate(
                "Notifications",
                {
                  userProfile,
                }
              )
            }
          >
            <Text
              style={
                styles.notificationButtonText
              }
            >
              🔔 Notifications
            </Text>
          </TouchableOpacity>

          {isPhccUser && (
            <TouchableOpacity
              style={styles.contextSwitchButton}
              onPress={() => setPhccContextModalVisible(true)}
              accessibilityLabel="Switch PHCC center and clinic"
            >
              <Text style={styles.contextSwitchIcon}>⇄</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => {
              clearPhccWorkContext();
              navigation.replace(
                "Login"
              );
            }}
          >
            <Text
              style={styles.logout}
            >
              Logout
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isPhccUser && selectedCenterId && clinicNumber.trim() !== "" && (
        <View style={styles.contextBanner}>
          <Text style={styles.contextBannerText}>
            {selectedCenterName} · Clinic {clinicNumber.trim()}
          </Text>
        </View>
      )}

      <View style={styles.filters}>
        {statusTabs.map(
          (filterName) => (
            <TouchableOpacity
              key={filterName}
              style={[
                styles.statusFilter,
                statusFilter ===
                  filterName &&
                  styles.statusFilterSelected,
              ]}
              onPress={() =>
                setStatusFilter(
                  filterName
                )
              }
            >
              <Text
                style={
                  statusFilter ===
                  filterName
                    ? styles.filterTextSelected
                    : styles.filterText
                }
              >
                {filterName}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>


      {canProcess && (
        <View
          style={styles.filters}
        >
          {[
            "All",
            "Hospital",
            "PHCC",
          ].map(
            (filterName) => (
              <TouchableOpacity
                key={filterName}
                style={[
                  styles.typeFilter,
                  typeFilter ===
                    filterName &&
                    styles.typeFilterSelected,
                ]}
                onPress={() =>
                  setTypeFilter(
                    filterName
                  )
                }
              >
                <Text>
                  {filterName}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>
      )}


      {!canProcess && (
        <TouchableOpacity
          style={
            styles.createButton
          }
          onPress={() =>
            navigation.navigate(
              "CreateRequest",
              {
                userProfile,
              }
            )
          }
        >
          <Text
            style={
              styles.createButtonText
            }
          >
            + New Request
          </Text>
        </TouchableOpacity>
      )}


      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
          />
        </View>
      ) : (
        <FlatList
          data={visibleRequests}
          keyExtractor={(request) =>
            `${request.request_type}-${request.request_id}`
          }
          renderItem={
            renderRequestCard
          }
          contentContainerStyle={
            styles.list
          }
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() =>
                loadRequests()
              }
            />
          }
          ListEmptyComponent={
            <Text
              style={styles.empty}
            >
              No requests here.
            </Text>
          }
        />
      )}


      <Modal
        visible={phccContextModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (selectedCenterId && clinicNumber.trim()) {
            setPhccContextModalVisible(false);
          }
        }}
      >
        <View style={styles.contextModalOverlay}>
          <View style={styles.contextModalCard}>
            <Text style={styles.contextModalTitle}>Select Work Location</Text>
            <Text style={styles.contextModalHelp}>
              Requests will be shown for this PHCC center and clinic, regardless of which PHCC user submitted them.
            </Text>

            <Text style={styles.contextFieldLabel}>PHCC Center</Text>
            <TextInput
              style={styles.contextInput}
              value={centerSearch}
              placeholder="Type or choose PHCC center"
              onFocus={() => setShowCenterChoices(true)}
              onChangeText={(value) => {
                setCenterSearch(value);
                setSelectedCenterId("");
                setSelectedCenterName("");
                setShowCenterChoices(true);
              }}
            />

            {showCenterChoices && (
              <View style={styles.centerChoices}>
                {filteredPhccCenters.slice(0, 8).map((center) => (
                  <TouchableOpacity
                    key={center.center_id}
                    style={styles.centerChoice}
                    onPress={() => {
                      setSelectedCenterId(center.center_id);
                      setSelectedCenterName(center.center_name);
                      setCenterSearch(center.center_name);
                      setShowCenterChoices(false);
                    }}
                  >
                    <Text style={styles.centerChoiceText}>{center.center_name}</Text>
                  </TouchableOpacity>
                ))}
                {filteredPhccCenters.length === 0 && (
                  <Text style={styles.noCenterText}>No matching center</Text>
                )}
              </View>
            )}

            <Text style={styles.contextFieldLabel}>Clinic Number</Text>
            <TextInput
              style={styles.contextInput}
              value={clinicNumber}
              placeholder="Enter clinic number"
              keyboardType="default"
              onChangeText={setClinicNumber}
            />

            <View style={styles.contextModalActions}>
              {savedPhccContext?.center_id && (
                <TouchableOpacity
                  style={styles.contextCancelButton}
                  onPress={() => setPhccContextModalVisible(false)}
                >
                  <Text style={styles.contextCancelText}>Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.contextSaveButton}
                onPress={selectPhccContext}
              >
                <Text style={styles.contextSaveText}>Select</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={
          deleteModalVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          closeDeleteModal
        }
      >
        <View
          style={
            styles.modalOverlay
          }
        >
          <View
            style={
              styles.modalCard
            }
          >
            <Text
              style={
                styles.modalTitle
              }
            >
              Delete Request
            </Text>

            <Text
              style={
                styles.modalDescription
              }
            >
              This request will not be
              permanently erased. Enter
              the reason for deleting it.
              The reason, your name and
              the deletion time will be
              saved as evidence.
            </Text>

            {requestToDelete && (
              <View
                style={
                  styles.selectedRequestBox
                }
              >
                <Text
                  style={
                    styles.selectedRequestTitle
                  }
                >
                  {
                    requestToDelete.title
                  }
                </Text>

                <Text
                  style={
                    styles.selectedRequestLocation
                  }
                >
                  {
                    requestToDelete.location_name
                  }
                </Text>
              </View>
            )}

            <TextInput
              style={
                styles.reasonInput
              }
              multiline
              textAlignVertical="top"
              placeholder="Example: Duplicate request submitted by mistake"
              value={deletionReason}
              onChangeText={
                setDeletionReason
              }
              editable={!deleting}
            />

            <View
              style={
                styles.modalActions
              }
            >
              <TouchableOpacity
                style={
                  styles.cancelButton
                }
                onPress={
                  closeDeleteModal
                }
                disabled={deleting}
              >
                <Text
                  style={
                    styles.cancelButtonText
                  }
                >
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={
                  styles.confirmDeleteButton
                }
                onPress={
                  deleteRequest
                }
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator
                    color="#ffffff"
                  />
                ) : (
                  <Text
                    style={
                      styles.confirmDeleteText
                    }
                  >
                    Continue
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}


const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#f3f6fa",
    },

    header: {
      backgroundColor: "#ffffff",
      padding: 16,
      flexDirection: "row",
      justifyContent:
        "space-between",
      alignItems: "center",
      gap: 10,
    },

    userInfo: {
      flex: 1,
      paddingRight: 8,
    },

    userName: {
      fontSize: 17,
      fontWeight: "800",
      color: "#123a63",
    },

    userRole: {
      fontSize: 12,
      color: "#667085",
      marginTop: 2,
    },

    headerActions: {
      alignItems: "flex-end",
      gap: 9,
    },

    notificationButton: {
      backgroundColor: "#e3f2fd",
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "#90caf9",
    },

    notificationButtonText: {
      color: "#1565c0",
      fontWeight: "800",
      fontSize: 12,
    },

    contextSwitchButton: {
      width: 38,
      height: 34,
      borderRadius: 8,
      backgroundColor: "#eef4fb",
      borderWidth: 1,
      borderColor: "#b7c9dd",
      alignItems: "center",
      justifyContent: "center",
    },

    contextSwitchIcon: {
      color: "#1f2937",
      fontSize: 24,
      fontWeight: "900",
      lineHeight: 25,
    },

    contextBanner: {
      backgroundColor: "#e3f2fd",
      borderBottomWidth: 1,
      borderBottomColor: "#bbdefb",
      paddingHorizontal: 16,
      paddingVertical: 8,
    },

    contextBannerText: {
      color: "#12549a",
      fontWeight: "800",
      fontSize: 13,
      textAlign: "center",
    },

    contextModalOverlay: {
      flex: 1,
      backgroundColor: "rgba(15, 23, 42, 0.55)",
      justifyContent: "center",
      padding: 22,
    },

    contextModalCard: {
      backgroundColor: "#ffffff",
      borderRadius: 16,
      padding: 20,
      shadowColor: "#000000",
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 8,
    },

    contextModalTitle: {
      color: "#123a63",
      fontSize: 22,
      fontWeight: "900",
      marginBottom: 6,
    },

    contextModalHelp: {
      color: "#667085",
      lineHeight: 20,
      marginBottom: 18,
    },

    contextFieldLabel: {
      color: "#263648",
      fontWeight: "800",
      marginBottom: 7,
      marginTop: 8,
    },

    contextInput: {
      borderWidth: 1,
      borderColor: "#b7c9dd",
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 11,
      backgroundColor: "#f8fbff",
      color: "#1f2937",
    },

    centerChoices: {
      borderWidth: 1,
      borderColor: "#d7e1ec",
      borderRadius: 10,
      marginTop: 5,
      maxHeight: 220,
      overflow: "hidden",
      backgroundColor: "#ffffff",
    },

    centerChoice: {
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: "#d7e1ec",
    },

    centerChoiceText: {
      color: "#123a63",
      fontWeight: "700",
    },

    noCenterText: {
      color: "#667085",
      padding: 12,
      textAlign: "center",
    },

    contextModalActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 10,
      marginTop: 20,
    },

    contextCancelButton: {
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: "#e8eef5",
    },

    contextCancelText: {
      color: "#344054",
      fontWeight: "800",
    },

    contextSaveButton: {
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 9,
      backgroundColor: "#1565c0",
    },

    contextSaveText: {
      color: "#ffffff",
      fontWeight: "900",
    },

    logout: {
      color: "#c62828",
      fontWeight: "700",
    },

    filters: {
      flexDirection: "row",
      paddingHorizontal: 12,
      paddingTop: 10,
      gap: 8,
    },

    statusFilter: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 3,
      borderRadius: 8,
      backgroundColor: "#e8eef5",
      alignItems: "center",
    },

    statusFilterSelected: {
      backgroundColor: "#1565c0",
    },

    filterText: {
      fontWeight: "700",
      fontSize: 12,
    },

    filterTextSelected: {
      fontWeight: "700",
      color: "#ffffff",
      fontSize: 12,
    },

    typeFilter: {
      flex: 1,
      padding: 8,
      borderWidth: 1,
      borderColor: "#d0d5dd",
      borderRadius: 8,
      alignItems: "center",
      backgroundColor: "#ffffff",
    },

    typeFilterSelected: {
      backgroundColor: "#dbeafe",
      borderColor: "#1565c0",
    },

    createButton: {
      margin: 12,
      marginBottom: 0,
      backgroundColor: "#2e7d32",
      padding: 13,
      borderRadius: 9,
      alignItems: "center",
    },

    createButtonText: {
      color: "#ffffff",
      fontWeight: "800",
    },

    list: {
      padding: 12,
      paddingBottom: 30,
    },

    card: {
      backgroundColor: "#ffffff",
      borderRadius: 12,
      padding: 15,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: "#e4e7ec",
    },

    urgentCard: {
      borderColor: "#d32f2f",
      borderWidth: 2,
    },

    deletedCard: {
      borderColor: "#9e9e9e",
      backgroundColor: "#fafafa",
    },

    topRow: {
      flexDirection: "row",
      gap: 7,
      marginBottom: 8,
    },

    badge: {
      backgroundColor: "#e8eef5",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 5,
      fontSize: 10,
      fontWeight: "800",
    },

    urgentBadge: {
      backgroundColor: "#d32f2f",
      color: "#ffffff",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 5,
      fontSize: 10,
      fontWeight: "800",
    },

    deletedBadge: {
      backgroundColor: "#616161",
      color: "#ffffff",
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 5,
      fontSize: 10,
      fontWeight: "800",
    },

    title: {
      fontSize: 17,
      fontWeight: "800",
    },

    location: {
      color: "#475467",
      marginTop: 3,
    },

    meta: {
      fontSize: 12,
      color: "#667085",
      marginTop: 5,
    },

    statusBox: {
      flexDirection: "row",
      justifyContent:
        "space-between",
      backgroundColor: "#f8fafc",
      padding: 10,
      borderRadius: 8,
      marginTop: 12,
    },

    statusText: {
      color: "#1565c0",
      fontWeight: "800",
    },

    deletedStatusText: {
      color: "#c62828",
    },

    actions: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },

    secondaryButton: {
      flex: 1,
      borderWidth: 1,
      borderColor: "#1565c0",
      borderRadius: 8,
      padding: 11,
      alignItems: "center",
    },

    secondaryButtonText: {
      color: "#1565c0",
      fontWeight: "800",
    },

    quickReadyButton: {
      backgroundColor: "#15803d",
      borderRadius: 10,
      padding: 14,
      alignItems: "center",
      marginTop: 12,
    },

    collectionButton: {
      flex: 1,
      backgroundColor: "#15803d",
      borderRadius: 8,
      padding: 11,
      alignItems: "center",
    },

    primaryButton: {
      flex: 1,
      backgroundColor: "#1565c0",
      borderRadius: 8,
      padding: 11,
      alignItems: "center",
    },

    primaryButtonText: {
      color: "#ffffff",
      fontWeight: "800",
    },

    deleteButton: {
      borderWidth: 1,
      borderColor: "#c62828",
      borderRadius: 8,
      padding: 10,
      alignItems: "center",
      marginTop: 8,
      backgroundColor: "#fff5f5",
    },

    deleteButtonText: {
      color: "#c62828",
      fontWeight: "800",
    },

    deletionEvidence: {
      marginTop: 12,
      padding: 12,
      backgroundColor: "#f1f3f5",
      borderRadius: 8,
      borderLeftWidth: 4,
      borderLeftColor: "#616161",
    },

    evidenceHeading: {
      fontWeight: "800",
      marginBottom: 6,
      color: "#424242",
    },

    evidenceText: {
      fontSize: 12,
      color: "#555555",
      marginBottom: 3,
    },

    reasonText: {
      fontSize: 12,
      color: "#333333",
      fontWeight: "700",
      marginTop: 3,
    },

    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },

    empty: {
      textAlign: "center",
      color: "#667085",
      marginTop: 40,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor:
        "rgba(0, 0, 0, 0.45)",
      justifyContent: "center",
      padding: 20,
    },

    modalCard: {
      backgroundColor: "#ffffff",
      borderRadius: 14,
      padding: 18,
    },

    modalTitle: {
      fontSize: 20,
      fontWeight: "800",
      color: "#c62828",
    },

    modalDescription: {
      color: "#667085",
      lineHeight: 20,
      marginTop: 8,
    },

    selectedRequestBox: {
      backgroundColor: "#f3f6fa",
      borderRadius: 8,
      padding: 10,
      marginTop: 12,
    },

    selectedRequestTitle: {
      fontWeight: "800",
    },

    selectedRequestLocation: {
      color: "#667085",
      marginTop: 2,
    },

    reasonInput: {
      borderWidth: 1,
      borderColor: "#d0d5dd",
      borderRadius: 8,
      minHeight: 110,
      padding: 12,
      marginTop: 14,
    },

    modalActions: {
      flexDirection: "row",
      gap: 8,
      marginTop: 14,
    },

    cancelButton: {
      flex: 1,
      borderWidth: 1,
      borderColor: "#d0d5dd",
      borderRadius: 8,
      padding: 12,
      alignItems: "center",
    },

    cancelButtonText: {
      fontWeight: "800",
      color: "#475467",
    },

    confirmDeleteButton: {
      flex: 1,
      backgroundColor: "#c62828",
      borderRadius: 8,
      padding: 12,
      alignItems: "center",
    },

    confirmDeleteText: {
      color: "#ffffff",
      fontWeight: "800",
    },
  });