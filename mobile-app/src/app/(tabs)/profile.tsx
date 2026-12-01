import { View, Text, StyleSheet, Pressable, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { logout } from '@/services/auth';
const options = [
  { icon: "📍", title: "Saved Addresses" },
  { icon: "💳", title: "Payment Methods" },
  { icon: "⭐", title: "My Reviews" },
  { icon: "🎧", title: "Help & Support" },
  { icon: "⚙️", title: "Settings" },
];

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>My Profile</Text>
      <TouchableOpacity
        onPress={logout}
        style={{
          backgroundColor: "#087F75",
          padding: 15,
          borderRadius: 10,
          marginTop: 20,
        }}
      >
        <Text
          style={{ color: "#FFFFFF", textAlign: "center", fontWeight: "700" }}
        >
          Logout
        </Text>
      </TouchableOpacity>
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👤</Text>
        </View>
        <View>
          <Text style={styles.name}>Welcome to HomeEase</Text>
          <Text style={styles.phone}>Manage your account</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Account Settings</Text>

      {options.map((item) => (
        <Pressable key={item.title} style={styles.option}>
          <Text style={styles.optionIcon}>{item.icon}</Text>
          <Text style={styles.optionTitle}>{item.title}</Text>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}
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
});
