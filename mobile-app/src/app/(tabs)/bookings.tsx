import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BookingsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>My Bookings</Text>
      <Text style={styles.subtitle}>Manage your home service bookings</Text>

      <View style={styles.tabs}>
        <Text style={styles.activeTab}>Upcoming</Text>
        <Text style={styles.tab}>Completed</Text>
        <Text style={styles.tab}>Cancelled</Text>
      </View>

      <View style={styles.emptyCard}>
        <Text style={styles.emoji}>📅</Text>
        <Text style={styles.heading}>No bookings yet</Text>
        <Text style={styles.description}>
          Your upcoming service bookings will appear here.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA", padding: 20 },
  title: { fontSize: 25, fontWeight: "800", color: "#172B2A", marginTop: 15 },
  subtitle: { fontSize: 13, color: "#89928F", marginTop: 7 },
  tabs: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
    borderBottomWidth: 1,
    borderColor: "#E5EAE8",
    paddingBottom: 14,
  },
  activeTab: { color: "#087F75", fontWeight: "800", fontSize: 13 },
  tab: { color: "#89928F", fontSize: 13 },
  emptyCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
  },
  emoji: { fontSize: 55 },
  heading: { fontSize: 19, fontWeight: "800", color: "#172B2A", marginTop: 18 },
  description: {
    fontSize: 13,
    color: "#89928F",
    textAlign: "center",
    marginTop: 8,
  },
});
