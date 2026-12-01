import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { logout } from "@/services/auth";

const options = [
  { icon: "📍", title: "Saved Addresses", route: "/addresses" as const },
  { icon: "📅", title: "My Bookings", route: "/(tabs)/bookings" as const },
  { icon: "🏷️", title: "Offers & Deals", route: "/(tabs)/offers" as const },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("Welcome to HomeEase");
  const [customerPhone, setCustomerPhone] = useState("Manage your account");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const raw = await AsyncStorage.getItem("homeease_customer");
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.name) setCustomerName(parsed.name);
        if (parsed?.phone) setCustomerPhone(parsed.phone);
      } catch {
        // Ignore malformed customer JSON.
      }
    };
    loadProfile();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>My Profile</Text>

      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👤</Text>
        </View>
        <View>
          <Text style={styles.name}>{customerName}</Text>
          <Text style={styles.phone}>{customerPhone}</Text>
        </View>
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

      <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA", padding: 20 },
  title: { fontSize: 25, fontWeight: "800", color: "#172B2A", marginTop: 15 },
  userCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 25,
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
  phone: { fontSize: 12, color: "#89928F", marginTop: 5 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 30,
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
  arrow: { color: "#89928F", fontSize: 23 },
  logoutBtn: {
    backgroundColor: "#087F75",
    padding: 15,
    borderRadius: 12,
    marginTop: 24,
  },
  logoutText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 14,
  },
});
