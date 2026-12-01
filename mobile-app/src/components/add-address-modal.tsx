import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  City,
  CustomerAddress,
  createAddress,
  extractApiError,
  extractFieldErrors,
  fetchCities,
} from "@/services/homeease";

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: (address: CustomerAddress) => void;
};

const LABEL_PRESETS = ["Home", "Office", "Other"];

export function AddAddressModal({ visible, onClose, onCreated }: Props) {
  const [cities, setCities] = useState<City[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const [cityId, setCityId] = useState<number | null>(null);
  const [label, setLabel] = useState("Home");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [landmark, setLandmark] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [isDefault, setIsDefault] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");

  useEffect(() => {
    if (!visible) return;

    let active = true;
    const init = async () => {
      setFieldErrors({});
      setGeneralError("");
      setLoadingCities(true);
      try {
        const [cityList, rawCustomer] = await Promise.all([
          fetchCities(),
          AsyncStorage.getItem("homeease_customer"),
        ]);
        if (!active) return;

        setCities(cityList);
        if (cityList.length > 0) {
          setCityId((prev) => prev ?? cityList[0].id);
        }

        if (rawCustomer) {
          try {
            const customer = JSON.parse(rawCustomer);
            if (customer?.name && !contactName) setContactName(customer.name);
            if (customer?.phone && !contactPhone) setContactPhone(customer.phone);
          } catch {
            // Ignore malformed stored customer JSON.
          }
        }
      } catch (err: any) {
        if (active) {
          setGeneralError(
            extractApiError(err, "Unable to load available cities."),
          );
        }
      } finally {
        if (active) setLoadingCities(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [visible]);

  const resetForm = () => {
    setLabel("Home");
    setAddressLine("");
    setLandmark("");
    setPostalCode("");
    setFieldErrors({});
    setGeneralError("");
  };

  const handleSave = async () => {
    const errors: Record<string, string> = {};
    if (!cityId) errors.city_id = "Please select a city.";
    if (!label.trim()) errors.label = "Label is required.";
    if (!contactName.trim()) errors.contact_name = "Contact name is required.";
    if (!contactPhone.trim()) errors.contact_phone = "Contact phone is required.";
    if (!addressLine.trim()) errors.address_line = "Address line is required.";
    if (!postalCode.trim()) errors.postal_code = "Postal code is required.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setSubmitting(true);
      setFieldErrors({});
      setGeneralError("");

      const created = await createAddress({
        city_id: cityId!,
        label: label.trim(),
        contact_name: contactName.trim(),
        contact_phone: contactPhone.trim(),
        address_line: addressLine.trim(),
        ...(landmark.trim() ? { landmark: landmark.trim() } : {}),
        postal_code: postalCode.trim(),
        is_default: isDefault,
      });

      resetForm();
      onCreated(created);
    } catch (err: any) {
      const apiFields = extractFieldErrors(err);
      setFieldErrors(apiFields);
      if (Object.keys(apiFields).length === 0) {
        setGeneralError(extractApiError(err, "Unable to save address."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Add Service Address</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContent}
          >
            <Text style={styles.label}>Address Label</Text>
            <View style={styles.chipRow}>
              {LABEL_PRESETS.map((preset) => {
                const active = label === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setLabel(preset)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {!!fieldErrors.label && (
              <Text style={styles.fieldError}>{fieldErrors.label}</Text>
            )}

            <Text style={styles.label}>City *</Text>
            {loadingCities ? (
              <ActivityIndicator color="#087F75" style={{ marginVertical: 8 }} />
            ) : (
              <View style={styles.chipRow}>
                {cities.map((city) => {
                  const active = cityId === city.id;
                  return (
                    <Pressable
                      key={city.id}
                      onPress={() => setCityId(city.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {city.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            {!!fieldErrors.city_id && (
              <Text style={styles.fieldError}>{fieldErrors.city_id}</Text>
            )}

            <Text style={styles.label}>Contact Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor="#929B98"
              value={contactName}
              onChangeText={setContactName}
            />
            {!!fieldErrors.contact_name && (
              <Text style={styles.fieldError}>{fieldErrors.contact_name}</Text>
            )}

            <Text style={styles.label}>Contact Phone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+919876543210"
              placeholderTextColor="#929B98"
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={setContactPhone}
            />
            {!!fieldErrors.contact_phone && (
              <Text style={styles.fieldError}>{fieldErrors.contact_phone}</Text>
            )}

            <Text style={styles.label}>Full Address *</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="House/Flat no., Street, Area"
              placeholderTextColor="#929B98"
              multiline
              value={addressLine}
              onChangeText={setAddressLine}
            />
            {!!fieldErrors.address_line && (
              <Text style={styles.fieldError}>{fieldErrors.address_line}</Text>
            )}

            <Text style={styles.label}>Landmark (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Near park, mall, etc."
              placeholderTextColor="#929B98"
              value={landmark}
              onChangeText={setLandmark}
            />
            {!!fieldErrors.landmark && (
              <Text style={styles.fieldError}>{fieldErrors.landmark}</Text>
            )}

            <Text style={styles.label}>Postal Code *</Text>
            <TextInput
              style={styles.input}
              placeholder="324001"
              placeholderTextColor="#929B98"
              keyboardType="number-pad"
              maxLength={10}
              value={postalCode}
              onChangeText={setPostalCode}
            />
            {!!fieldErrors.postal_code && (
              <Text style={styles.fieldError}>{fieldErrors.postal_code}</Text>
            )}

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Set as default address</Text>
              <Switch
                value={isDefault}
                onValueChange={setIsDefault}
                trackColor={{ false: "#D5DDD9", true: "#9AD5CD" }}
                thumbColor={isDefault ? "#087F75" : "#FFFFFF"}
              />
            </View>

            {!!generalError && (
              <View style={styles.errorBox}>
                <Text style={styles.errorBoxText}>{generalError}</Text>
              </View>
            )}

            <Pressable
              style={[styles.saveBtn, submitting && styles.disabled]}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save Address</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%",
    paddingTop: 18,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF0EF",
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172B2A",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F2F5F4",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 15,
    color: "#45534F",
    fontWeight: "700",
  },
  formContent: {
    padding: 20,
    paddingBottom: 32,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#344440",
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F4F6F5",
    borderWidth: 1,
    borderColor: "#E4EAE7",
  },
  chipActive: {
    backgroundColor: "#087F75",
    borderColor: "#087F75",
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#45534F",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#DDE5E2",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: "#172B2A",
    backgroundColor: "#FAFAFA",
  },
  multiline: {
    minHeight: 74,
    textAlignVertical: "top",
  },
  fieldError: {
    color: "#B42318",
    fontSize: 11,
    marginTop: 5,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#344440",
  },
  errorBox: {
    backgroundColor: "#FCECEC",
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  errorBoxText: {
    color: "#B42318",
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: "#087F75",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 22,
  },
  disabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
