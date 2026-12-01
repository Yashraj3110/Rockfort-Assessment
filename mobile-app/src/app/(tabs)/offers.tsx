import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const offers = [
  {
    code: "WELCOME20",
    discount: "20% OFF",
    title: "Welcome to HomeEase",
    detail: "On your first service booking",
    color: "#087F75",
  },
  {
    code: "CLEAN10",
    discount: "10% OFF",
    title: "Cleaning Special",
    detail: "Save on selected cleaning services",
    color: "#E68A36",
  },
];

export default function OffersScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Offers & Deals</Text>
        <Text style={styles.subtitle}>Save more on your home services</Text>

        {offers.map((offer) => (
          <View
            key={offer.code}
            style={[styles.card, { backgroundColor: offer.color }]}
          >
            <Text style={styles.discount}>{offer.discount}</Text>
            <Text style={styles.offerTitle}>{offer.title}</Text>
            <Text style={styles.detail}>{offer.detail}</Text>
            <View style={styles.codeBox}>
              <Text style={styles.code}>{offer.code}</Text>
              <Text style={styles.copy}>Use code at checkout</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA", padding: 20 },
  title: { fontSize: 25, fontWeight: "800", color: "#172B2A", marginTop: 15 },
  subtitle: { fontSize: 13, color: "#89928F", marginTop: 7, marginBottom: 25 },
  card: { borderRadius: 18, padding: 22, marginBottom: 17 },
  discount: { color: "#FFFFFF", fontSize: 27, fontWeight: "900" },
  offerTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 12,
  },
  detail: { color: "#E1F5F1", fontSize: 13, marginTop: 5 },
  codeBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 12,
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  code: { color: "#087F75", fontWeight: "900", letterSpacing: 1 },
  copy: { color: "#89928F", fontSize: 10 },
});
