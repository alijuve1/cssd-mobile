import React, {
  useEffect,
  useMemo,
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

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import {
  API_BASE,
  apiRequest,
} from "./apiConfig";


/*
|--------------------------------------------------------------------------
| PHCC instrument list
|--------------------------------------------------------------------------
| Users can:
| 1. Tap the instrument field to see the full list.
| 2. Scroll through the list.
| 3. Type to search and filter the list.
| 4. Select an instrument from the list.
|--------------------------------------------------------------------------
*/

const PHCC_INSTRUMENTS = [
  "High Speed Handpiece",
  "Low Speed Handpiece",
  "Straight Handpiece",
  "Scaler Hand,Key",
  "Air / Water Tip",
  "Ruler",
  "Burs",
  "Acrylic Burs",
  "Syringe",
  "Examination Set",
  "Periodontal Probe",
  "Plastic",
  "GI Holder",
  "Mixing Spatula",
  "Scissor",
  "Spoon Excavator",
  "Condenser",
  "Composite Set",
  "Brush Holder",
  "Articulating Paper Holder",
  "Rubber Dam Set",
  "Clamp",
  "Auto Matrix : Screw/Cutter",
  "Endo Explorer",
  "Tofflemire Matrix",
  "Lower Forceps",
  "Upper Forceps",
  "Lower Forceps (Pedo)",
  "Upper Forceps (Pedo)",
  "Elevator",
  "File",
  "Mirror",
  "Tweezer",
  "Explorer",
  "Amalgam Carrier"
];


/*
|--------------------------------------------------------------------------
| Empty instrument row
|--------------------------------------------------------------------------
*/

const createBlankInstrument = () => ({
  instrument_name: "",
  quantity: "",
  item_notes: "",
});


export default function CreateRequestScreen({
  route,
  navigation,
}) {
  const userProfile = route.params.userProfile;

  /*
  |--------------------------------------------------------------------------
  | Determine whether this is a PHCC user
  |--------------------------------------------------------------------------
  */

  const isPHCC = useMemo(() => {
    return (
      Number(userProfile.role_id) === 3 &&
      userProfile.department_name
        ?.trim()
        .toLowerCase() === "phcc"
    );
  }, [userProfile]);


  /*
  |--------------------------------------------------------------------------
  | General request states
  |--------------------------------------------------------------------------
  */

  const [submitting, setSubmitting] =
    useState(false);

  const [urgent, setUrgent] =
    useState(false);

  const [remarks, setRemarks] =
    useState("");


  /*
  |--------------------------------------------------------------------------
  | Hospital request states
  |--------------------------------------------------------------------------
  */

  const [instrumentName, setInstrumentName] =
    useState("");

  const [itemType, setItemType] =
    useState("Single Instrument");


  /*
  |--------------------------------------------------------------------------
  | PHCC request states
  |--------------------------------------------------------------------------
  */

  const [centers, setCenters] =
    useState([]);

  const [centerId, setCenterId] =
    useState(null);

  const [centerSearch, setCenterSearch] =
    useState("");

  const [showCenters, setShowCenters] =
    useState(false);

  const [clinicNumber, setClinicNumber] =
    useState("");

  const [items, setItems] = useState([
    createBlankInstrument(),
    createBlankInstrument(),
    createBlankInstrument(),
  ]);

  /*
  |--------------------------------------------------------------------------
  | Stores the row number whose instrument dropdown is open
  |--------------------------------------------------------------------------
  */

  const [
    openInstrumentIndex,
    setOpenInstrumentIndex,
  ] = useState(null);


  /*
  |--------------------------------------------------------------------------
  | Load PHCC centers created by the administrator
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!isPHCC) {
      return;
    }

    const loadCenters = async () => {
      try {
        const response = await apiRequest(
          `${API_BASE}/get_phcc_centers_mobile.php?user_id=${userProfile.user_id}`
        );

        setCenters(response.centers || []);
      } catch (error) {
        Alert.alert(
          "PHCC Centers",
          error.message
        );
      }
    };

    loadCenters();
  }, [
    isPHCC,
    userProfile.user_id,
  ]);


  /*
  |--------------------------------------------------------------------------
  | Update one PHCC instrument row
  |--------------------------------------------------------------------------
  */

  const updateItem = (
    rowIndex,
    field,
    value
  ) => {
    setItems((currentItems) =>
      currentItems.map(
        (currentItem, currentIndex) =>
          currentIndex === rowIndex
            ? {
                ...currentItem,
                [field]: value,
              }
            : currentItem
      )
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Filter PHCC centers while the user types
  |--------------------------------------------------------------------------
  */

  const filteredCenters =
    centers.filter((center) => {
      const searchText = centerSearch
        .trim()
        .toLowerCase();

      if (searchText === "") {
        return true;
      }

      return center.center_name
        .toLowerCase()
        .includes(searchText);
    });


  /*
  |--------------------------------------------------------------------------
  | Filter PHCC instruments while the user types
  |--------------------------------------------------------------------------
  | When the search field is empty, the full instrument list is returned.
  |--------------------------------------------------------------------------
  */

  const getMatchingInstruments = (
    searchValue
  ) => {
    const searchText = searchValue
      .trim()
      .toLowerCase();

    if (searchText === "") {
      return PHCC_INSTRUMENTS;
    }

    return PHCC_INSTRUMENTS.filter(
      (instrument) =>
        instrument
          .toLowerCase()
          .includes(searchText)
    );
  };


  /*
  |--------------------------------------------------------------------------
  | Create and share request PDF
  |--------------------------------------------------------------------------
  */

  const createRequestPDF = async (
    responseData
  ) => {
    const selectedCenter =
      centers.find(
        (center) =>
          Number(center.center_id) ===
          Number(centerId)
      );

    const pdfItems = isPHCC
      ? items.filter(
          (item) =>
            item.instrument_name.trim() !== ""
        )
      : [
          {
            instrument_name:
              instrumentName,
            quantity: 1,
            item_notes: remarks,
          },
        ];

    const itemRows = pdfItems
      .map(
        (item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${item.instrument_name}</td>
            <td>${item.quantity || "-"}</td>
            <td>${item.item_notes || "-"}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <body
          style="
            font-family: Arial;
            padding: 28px;
          "
        >
          <h2>Request Proof</h2>

          <p>
            <b>Request ID:</b>
            ${responseData.request_id}
          </p>

          <p>
            <b>Submitted By:</b>
            ${userProfile.full_name}
          </p>

          <p>
            <b>Department / Center:</b>
            ${
              isPHCC
                ? selectedCenter?.center_name ||
                  ""
                : userProfile.department_name
            }
          </p>

          ${
            isPHCC
              ? `
                <p>
                  <b>Clinic:</b>
                  ${clinicNumber}
                </p>
              `
              : ""
          }

          <p>
            <b>Status:</b>
            Received
          </p>

          <p>
            <b>Urgent:</b>
            ${urgent ? "Yes" : "No"}
          </p>

          <table
            border="1"
            cellspacing="0"
            cellpadding="7"
            width="100%"
          >
            <tr>
              <th>No.</th>
              <th>Instrument</th>
              <th>Quantity</th>
              <th>Notes</th>
            </tr>

            ${itemRows}
          </table>
        </body>
      </html>
    `;

    const { uri } =
      await Print.printToFileAsync({
        html,
      });

    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
    });
  };


  /*
  |--------------------------------------------------------------------------
  | Submit hospital or PHCC request
  |--------------------------------------------------------------------------
  */

  const submitRequest = async () => {
    if (submitting) {
      return;
    }

    setSubmitting(true);

    try {
      let responseData;

      /*
      |--------------------------------------------------------------------------
      | PHCC request
      |--------------------------------------------------------------------------
      */

      if (isPHCC) {
        const completedItems = items
          .filter(
            (item) =>
              item.instrument_name.trim() !==
              ""
          )
          .map((item) => ({
            instrument_name:
              item.instrument_name.trim(),

            quantity: parseInt(
              item.quantity,
              10
            ),

            item_notes:
              item.item_notes.trim(),
          }));

        if (!centerId) {
          throw new Error(
            "Please select a PHCC center."
          );
        }

        if (!clinicNumber.trim()) {
          throw new Error(
            "Please enter the clinic number."
          );
        }

        if (completedItems.length === 0) {
          throw new Error(
            "Please select at least one instrument."
          );
        }

        const hasInvalidQuantity =
          completedItems.some(
            (item) =>
              !Number.isInteger(
                item.quantity
              ) ||
              item.quantity < 1
          );

        if (hasInvalidQuantity) {
          throw new Error(
            "Please enter a valid quantity for every instrument."
          );
        }

        responseData =
          await apiRequest(
            `${API_BASE}/create_phcc_request_mobile.php`,
            {
              method: "POST",

              body: JSON.stringify({
                user_id:
                  userProfile.user_id,

                center_id:
                  centerId,

                clinic_number:
                  clinicNumber.trim(),

                is_urgent:
                  urgent,

                remarks:
                  remarks.trim(),

                items:
                  completedItems,
              }),
            }
          );
      } else {
        /*
        |--------------------------------------------------------------------------
        | Hospital request
        |--------------------------------------------------------------------------
        */

        if (!instrumentName.trim()) {
          throw new Error(
            "Please enter the instrument or set name."
          );
        }

        responseData =
          await apiRequest(
            `${API_BASE}/create_hospital_request_mobile.php`,
            {
              method: "POST",

              body: JSON.stringify({
                user_id:
                  userProfile.user_id,

                instrument_name:
                  instrumentName.trim(),

                item_type:
                  itemType,

                is_urgent:
                  urgent,

                remarks:
                  remarks.trim(),
              }),
            }
          );
      }

      Alert.alert(
        "Request Submitted",
        `Request #${responseData.request_id} was saved successfully.`,
        [
          {
            text: "Save PDF",

            onPress: () =>
              createRequestPDF(
                responseData
              ),
          },

          {
            text: "Done",

            onPress: () =>
              navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Could Not Submit",
        error.message
      );
    } finally {
      setSubmitting(false);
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
          styles.content
        }
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        <Text style={styles.title}>
          {isPHCC
            ? "New PHCC Request"
            : "New Hospital Request"}
        </Text>

        <Text style={styles.userInformation}>
          {userProfile.full_name}
          {" · "}
          {userProfile.department_name}
        </Text>


        {isPHCC ? (
          <>
            {/*
            |--------------------------------------------------------------------------
            | PHCC center searchable dropdown
            |--------------------------------------------------------------------------
            */}

            <Text style={styles.label}>
              PHCC Center
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Type or select PHCC center"
              value={centerSearch}
              onFocus={() =>
                setShowCenters(true)
              }
              onChangeText={(value) => {
                setCenterSearch(value);
                setCenterId(null);
                setShowCenters(true);
              }}
            />

            {showCenters && (
              <View
                style={
                  styles.dropdownContainer
                }
              >
                <ScrollView
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  style={styles.dropdownScroll}
                >
                  {filteredCenters.map(
                    (center) => (
                      <TouchableOpacity
                        key={center.center_id}
                        style={
                          styles.dropdownItem
                        }
                        onPress={() => {
                          setCenterId(
                            center.center_id
                          );

                          setCenterSearch(
                            center.center_name
                          );

                          setShowCenters(
                            false
                          );
                        }}
                      >
                        <Text
                          style={
                            styles.dropdownText
                          }
                        >
                          {center.center_name}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}

                  {filteredCenters.length ===
                    0 && (
                    <Text
                      style={
                        styles.noMatchText
                      }
                    >
                      No matching PHCC
                      center
                    </Text>
                  )}
                </ScrollView>
              </View>
            )}


            {/*
            |--------------------------------------------------------------------------
            | Clinic number
            |--------------------------------------------------------------------------
            */}

            <Text style={styles.label}>
              Clinic Number
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Example: 1"
              keyboardType="number-pad"
              value={clinicNumber}
              onChangeText={
                setClinicNumber
              }
            />


            {/*
            |--------------------------------------------------------------------------
            | PHCC instruments
            |--------------------------------------------------------------------------
            */}

            <Text
              style={
                styles.sectionHeading
              }
            >
              Instruments
            </Text>

            {items.map(
              (item, rowIndex) => {
                const matchingInstruments =
                  getMatchingInstruments(
                    item.instrument_name
                  );

                return (
                  <View
                    key={rowIndex}
                    style={
                      styles.instrumentCard
                    }
                  >
                    <Text
                      style={
                        styles.instrumentNumber
                      }
                    >
                      Instrument{" "}
                      {rowIndex + 1}
                    </Text>
                    <Text style={styles.smallFieldLabel}>
                      Instrument Name
                    </Text>



                    
                    <TextInput
                      
                      style={styles.input}
                      placeholder="Tap or type to select instrument"
                      placeholderTextColor="#98a2b3"
                      value={item.instrument_name}
                      onFocus={() =>
                        setOpenInstrumentIndex(
                          rowIndex
                        )
                      }
                      onChangeText={(
                        value
                      ) => {
                        updateItem(
                          rowIndex,
                          "instrument_name",
                          value
                        );

                        setOpenInstrumentIndex(
                          rowIndex
                        );
                      }}
                    />


                    {/*
                    |--------------------------------------------------------------------------
                    | Searchable and scrollable instrument dropdown
                    |--------------------------------------------------------------------------
                    */}

                    {openInstrumentIndex ===
                      rowIndex && (
                      <View
                        style={
                          styles.dropdownContainer
                        }
                      >
                        <ScrollView
                          nestedScrollEnabled
                          keyboardShouldPersistTaps="handled"
                          style={
                            styles.instrumentDropdownScroll
                          }
                        >
                          {matchingInstruments.map(
                            (
                              instrument
                            ) => (
                              <TouchableOpacity
                                key={
                                  instrument
                                }
                                style={
                                  styles.dropdownItem
                                }
                                onPress={() => {
                                  updateItem(
                                    rowIndex,
                                    "instrument_name",
                                    instrument
                                  );

                                  setOpenInstrumentIndex(
                                    null
                                  );
                                }}
                              >
                                <Text
                                  style={
                                    styles.dropdownText
                                  }
                                >
                                  {
                                    instrument
                                  }
                                </Text>
                              </TouchableOpacity>
                            )
                          )}

                          {matchingInstruments.length ===
                            0 && (
                            <Text
                              style={
                                styles.noMatchText
                              }
                            >
                              No matching
                              instrument
                            </Text>
                          )}
                        </ScrollView>
                      </View>
                    )}


                    {/*
                    |--------------------------------------------------------------------------
                    | Quantity and row note
                    |--------------------------------------------------------------------------
                    */}

<View style={styles.itemDetailsRow}>
  <View style={styles.quantityField}>
    <Text style={styles.smallFieldLabel}>
      Quantity
    </Text>

    <TextInput
      style={styles.input}
      placeholder="Enter quantity"
      placeholderTextColor="#98a2b3"
      keyboardType="number-pad"
      value={item.quantity}
      onChangeText={(value) =>
        updateItem(
          rowIndex,
          "quantity",
          value.replace(
            /[^0-9]/g,
            ""
          )
        )
      }
    />
  </View>

  <View style={styles.noteField}>
    <Text style={styles.smallFieldLabel}>
      Notes
    </Text>

    <TextInput
      style={styles.input}
      placeholder="Optional notes"
      placeholderTextColor="#98a2b3"
      value={item.item_notes}
      onChangeText={(value) =>
        updateItem(
          rowIndex,
          "item_notes",
          value
        )
      }
    />
  </View>
</View>

</View>
);
}
)}


            {/*
            |--------------------------------------------------------------------------
            | Add another instrument row
            |--------------------------------------------------------------------------
            */}

            {items.length < 40 && (
              <TouchableOpacity
                style={
                  styles.addInstrumentButton
                }
                onPress={() =>
                  setItems(
                    (currentItems) => [
                      ...currentItems,
                      createBlankInstrument(),
                    ]
                  )
                }
              >
                <Text
                  style={
                    styles.addInstrumentText
                  }
                >
                  + Add Instrument
                </Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <>
            {/*
            |--------------------------------------------------------------------------
            | Hospital instrument fields
            |--------------------------------------------------------------------------
            */}

            <Text style={styles.label}>
              Instrument / Set Name
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter instrument or set name"
              value={instrumentName}
              onChangeText={
                setInstrumentName
              }
            />

            <Text style={styles.label}>
              Item Type
            </Text>

            <View style={styles.row}>
              {[
                "Single Instrument",
                "Instrument Set",
              ].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.optionButton,
                    styles.flexOne,
                    itemType === type &&
                      styles.selectedOption,
                  ]}
                  onPress={() =>
                    setItemType(type)
                  }
                >
                  <Text>{type}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}


        {/*
        |--------------------------------------------------------------------------
        | Priority
        |--------------------------------------------------------------------------
        */}

        <Text style={styles.label}>
          Priority
        </Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.optionButton,
              styles.flexOne,
              !urgent &&
                styles.selectedOption,
            ]}
            onPress={() =>
              setUrgent(false)
            }
          >
            <Text>Normal</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.optionButton,
              styles.flexOne,
              urgent &&
                styles.urgentOption,
            ]}
            onPress={() =>
              setUrgent(true)
            }
          >
            <Text>Urgent</Text>
          </TouchableOpacity>
        </View>


        {/*
        |--------------------------------------------------------------------------
        | General request notes
        |--------------------------------------------------------------------------
        */}

        <Text style={styles.label}>
          Optional Notes
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.notesInput,
          ]}
          multiline
          placeholder="Add optional request notes"
          value={remarks}
          onChangeText={setRemarks}
        />


        {/*
        |--------------------------------------------------------------------------
        | Submit button
        |--------------------------------------------------------------------------
        */}

        <TouchableOpacity
          style={styles.submitButton}
          onPress={submitRequest}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator
              color="#ffffff"
            />
          ) : (
            <Text
              style={
                styles.submitButtonText
              }
            >
              Submit Request
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f6fa",
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  title: {
    fontSize: 23,
    fontWeight: "800",
    color: "#123a63",
  },

  userInformation: {
    backgroundColor: "#e8eef5",
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },

  label: {
    fontWeight: "800",
    marginTop: 18,
    marginBottom: 7,
  },

  sectionHeading: {
    fontSize: 18,
    fontWeight: "800",
    marginTop: 20,
  },

  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d0d5dd",
    borderRadius: 8,
    minHeight: 46,
    paddingHorizontal: 12,
    marginBottom: 8,
  },

  row: {
    flexDirection: "row",
    gap: 8,
  },

  flexOne: {
    flex: 1,
  },

  optionButton: {
    borderWidth: 1,
    borderColor: "#d0d5dd",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 11,
    marginBottom: 7,
    alignItems: "center",
  },

  selectedOption: {
    backgroundColor: "#dbeafe",
    borderColor: "#1565c0",
  },

  urgentOption: {
    backgroundColor: "#fee2e2",
    borderColor: "#d32f2f",
  },

  instrumentCard: {
    borderWidth: 1,
    borderColor: "#e4e7ec",
    backgroundColor: "#ffffff",
    borderRadius: 9,
    padding: 10,
    marginTop: 8,
  },

  instrumentNumber: {
    color: "#475467",
    fontWeight: "700",
    marginBottom: 8,
  },

  

  

  addInstrumentButton: {
    borderWidth: 1,
    borderColor: "#1565c0",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 10,
  },

  addInstrumentText: {
    color: "#1565c0",
    fontWeight: "800",
  },

  submitButton: {
    backgroundColor: "#2e7d32",
    borderRadius: 9,
    padding: 15,
    alignItems: "center",
    marginTop: 20,
  },

  submitButtonText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 16,
  },

  notesInput: {
    height: 90,
    textAlignVertical: "top",
    paddingTop: 12,
  },

  dropdownContainer: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d0d5dd",
    borderRadius: 8,
    marginTop: -5,
    marginBottom: 8,
    overflow: "hidden",
  },

  dropdownScroll: {
    maxHeight: 230,
  },

  instrumentDropdownScroll: {
    maxHeight: 230,
  },

  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eef1f4",
  },

  dropdownText: {
    color: "#101828",
    fontSize: 15,
  },

  noMatchText: {
    padding: 12,
    color: "#667085",
  },
  smallFieldLabel: {
  fontSize: 12,
  fontWeight: "800",
  color: "#344054",
  marginBottom: 5,
},

itemDetailsRow: {
  flexDirection: "row",
  gap: 8,
  alignItems: "flex-start",
},

quantityField: {
  flex: 0.38,
},

noteField: {
  flex: 0.62,
},
});