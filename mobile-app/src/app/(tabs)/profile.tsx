import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import ServerUrlModal from "@/components/ServerUrlModal";
import { DEFAULT_API_BASE_URL, getApiBaseUrl } from "@/services/api";
import { logout } from "@/services/auth";
import {
  CustomerProfile,
  extractApiError,
  extractFieldErrors,
  fetchCustomerProfile,
  updateCustomerProfile,
} from "@/services/homeease";

const options = [
  { icon: "📍", title: "Saved Addresses", route: "/addresses" as const },
  { icon: "📅", title: "My Bookings", route: "/(tabs)/bookings" as const },
  { icon: "🏷️", title: "Offers & Deals", route: "/(tabs)/offers" as const },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [serverUrl, setServerUrl] = useState(DEFAULT_API_BASE_URL);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      getApiBaseUrl().then((url) => {
        if (active) setServerUrl(url);
      });

      const loadProfile = async () => {
        try {
          const raw = await AsyncStorage.getItem("homeease_customer");
          if (raw && active) {
            setCustomer(JSON.parse(raw));
          }
        } catch {
          // Ignore malformed cached JSON.
        }

        try {
          const fresh = await fetchCustomerProfile();
          if (active && fresh) {
            setCustomer(fresh);
            await AsyncStorage.setItem("homeease_customer", JSON.stringify(fresh));
          }
        } catch {
          // Keep cached details if offline.
        }
      };

      loadProfile();
      return () => {
        active = false;
      };
    }, []),
  );

  const openEditModal = () => {
    setNameInput(customer?.name || "");
    setEmailInput(customer?.email || "");
    setFieldErrors({});
    setGeneralError("");
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      setFieldErrors({ name: "Name is required." });
      return;
    }

    try {
      setSaving(true);
      setFieldErrors({});
      setGeneralError("");

      const res = await updateCustomerProfile({
        name: nameInput,
        email: emailInput,
      });

      setCustomer(res.customer);
      await AsyncStorage.setItem(
        "homeease_customer",
        JSON.stringify(res.customer),
      );
      setEditVisible(false);
      setSuccessMsg(res.message);
    } catch (err: any) {
      const apiFields = extractFieldErrors(err);
      setFieldErrors(apiFields);
      if (Object.keys(apiFields).length === 0) {
        setGeneralError(
          extractApiError(err, "Unable to update profile. Please try again."),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Profile</Text>

        {!!successMsg && (
          <View style={styles.successBanner}>
            <Text style={styles.successBannerText}>{successMsg}</Text>
          </View>
        )}

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>👤</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>
              {customer?.name || "Welcome to HomeEase"}
            </Text>
            <Text style={styles.phone}>
              {customer?.phone || "Manage your account"}
            </Text>
            {!!customer?.email && (
              <Text style={styles.email}>{customer.email}</Text>
            )}
          </View>
          <Pressable style={styles.editBtn} onPress={openEditModal}>
            <Text style={styles.editBtnText}>Edit</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Account Settings</Text>

        {options.map((item) => (
          <Pressable
            key={item.title}
            style={styles.option}
            onPress={() => router.push(item.route)}
          >
            <Text style={styles.optionIcon}>{item.icon}</Text>
            <Text style={styles.optionTitle}>{item.title}</Text>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}

        <Pressable
          style={styles.option}
          onPress={() => setServerModalVisible(true)}
        >
          <Text style={styles.optionIcon}>🌐</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Server Connection</Text>
            <Text style={styles.serverSubtext} numberOfLines={1}>
              {serverUrl}
            </Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable
                onPress={() => setEditVisible(false)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor="#929B98"
              value={nameInput}
              onChangeText={setNameInput}
            />
            {!!fieldErrors.name && (
              <Text style={styles.fieldError}>{fieldErrors.name}</Text>
            )}

            <Text style={styles.inputLabel}>Email (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#929B98"
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailInput}
              onChangeText={setEmailInput}
            />
            {!!fieldErrors.email && (
              <Text style={styles.fieldError}>{fieldErrors.email}</Text>
            )}

            <Text style={styles.inputLabel}>Phone Number</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyText}>{customer?.phone || "—"}</Text>
            </View>

            {!!generalError && (
              <Text style={styles.fieldError}>{generalError}</Text>
            )}

            <Pressable
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSaveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save Changes</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ServerUrlModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
        onSaved={(newUrl) => {
          setServerUrl(newUrl);
          setSuccessMsg(`Server URL updated to ${newUrl}`);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA", paddingHorizontal: 20 },
  title: { fontSize: 25, fontWeight: "800", color: "#172B2A", marginTop: 15 },
  successBanner: {
    backgroundColor: "#E5F5F2",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  successBannerText: { color: "#087F75", fontSize: 12, fontWeight: "700" },
  userCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
  },
  avatar: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: "#E5F5F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  avatarText: { fontSize: 27 },
  name: { fontSize: 15, fontWeight: "800", color: "#172B2A" },
  phone: { fontSize: 12, color: "#89928F", marginTop: 4 },
  email: { fontSize: 12, color: "#087F75", marginTop: 3 },
  editBtn: {
    backgroundColor: "#E5F5F2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  editBtnText: { color: "#087F75", fontSize: 12, fontWeight: "700" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 28,
    marginBottom: 12,
  },
  option: {
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 13,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  optionIcon: { fontSize: 19, width: 38 },
  optionTitle: { flex: 1, color: "#344440", fontSize: 14, fontWeight: "600" },
  serverSubtext: { fontSize: 11, color: "#7B8582", marginTop: 2 },
  arrow: { color: "#89928F", fontSize: 23 },
  logoutBtn: {
    backgroundColor: "#087F75",
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 30,
  },
  logoutText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#172B2A" },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F2F5F4",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { fontSize: 15, fontWeight: "700", color: "#45534F" },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#344440",
    marginTop: 14,
    marginBottom: 7,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#DDE5E2",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#172B2A",
    backgroundColor: "#FAFAFA",
  },
  readonlyBox: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
    backgroundColor: "#F2F5F4",
  },
  readonlyText: { fontSize: 14, color: "#7C858A" },
  fieldError: { color: "#B42318", fontSize: 11, marginTop: 5 },
  saveBtn: {
    backgroundColor: "#087F75",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 22,
  },
  saveBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
