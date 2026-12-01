import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { AddAddressModal } from "@/components/add-address-modal";
import {
  CustomerAddress,
  deleteAddress,
  extractApiError,
  fetchAddresses,
  formatAddressSummary,
  setDefaultAddress,
} from "@/services/homeease";

export default function AddressesScreen() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [modalVisible, setModalVisible] = useState(false);

  const loadAddresses = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const list = await fetchAddresses();
      setAddresses(list);
    } catch (err: any) {
      setError(extractApiError(err, "Unable to load saved addresses."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleSetDefault = async (id: number) => {
    try {
      await setDefaultAddress(id);
      setAddresses((prev) =>
        prev.map((item) => ({ ...item, is_default: item.id === id })),
      );
    } catch (err: any) {
      Alert.alert("Error", extractApiError(err, "Unable to update default address."));
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert("Delete Address", "Remove this saved address?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAddress(id);
            loadAddresses(true);
          } catch (err: any) {
            Alert.alert("Error", extractApiError(err, "Unable to delete address."));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(tabs)/profile")
          }
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Saved Addresses</Text>
          <Text style={styles.subtitle}>Manage your service locations</Text>
        </View>

        <Pressable style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAddresses(true)}
            tintColor="#087F75"
          />
        }
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#087F75" />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryBtn} onPress={() => loadAddresses()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : addresses.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyEmoji}>📍</Text>
            <Text style={styles.emptyTitle}>No saved addresses</Text>
            <Text style={styles.emptySub}>
              Add an address to speed up your bookings.
            </Text>
            <Pressable
              style={styles.retryBtn}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.retryText}>+ Add Address</Text>
            </Pressable>
          </View>
        ) : (
          addresses.map((addr) => (
            <View key={addr.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>{addr.label}</Text>
                  {addr.is_default && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Default</Text>
                    </View>
                  )}
                </View>
                <Pressable onPress={() => handleDelete(addr.id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>

              <Text style={styles.addrText}>{formatAddressSummary(addr)}</Text>
              <Text style={styles.contactText}>
                {addr.contact_name} · {addr.contact_phone}
              </Text>

              {!addr.is_default && (
                <Pressable
                  style={styles.setDefaultBtn}
                  onPress={() => handleSetDefault(addr.id)}
                >
                  <Text style={styles.setDefaultText}>Set as Default</Text>
                </Pressable>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <AddAddressModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onCreated={() => {
          setModalVisible(false);
          loadAddresses(true);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  backText: { fontSize: 30, color: "#172B2A", marginTop: -4 },
  title: { fontSize: 20, fontWeight: "800", color: "#172B2A" },
  subtitle: { fontSize: 12, color: "#89928F", marginTop: 2 },
  addBtn: {
    backgroundColor: "#087F75",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  content: { padding: 20, flexGrow: 1 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    gap: 10,
  },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: "#172B2A" },
  emptySub: { fontSize: 12, color: "#89928F", textAlign: "center" },
  errorText: { fontSize: 13, color: "#B42318", textAlign: "center" },
  retryBtn: {
    backgroundColor: "#087F75",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 8,
  },
  retryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontSize: 14, fontWeight: "800", color: "#172B2A" },
  defaultBadge: {
    backgroundColor: "#E5F5F2",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  defaultText: { fontSize: 10, fontWeight: "700", color: "#087F75" },
  deleteText: { fontSize: 12, color: "#B42318", fontWeight: "600" },
  addrText: { fontSize: 13, color: "#45534F", marginTop: 8, lineHeight: 19 },
  contactText: { fontSize: 12, color: "#89928F", marginTop: 6 },
  setDefaultBtn: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#EAF5F2",
  },
  setDefaultText: { color: "#087F75", fontSize: 11, fontWeight: "700" },
});
