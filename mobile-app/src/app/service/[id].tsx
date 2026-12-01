import { useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

const services = [
  {
    id: 1,
    name: "Full Home Cleaning",
    category: "Cleaning",
    price: 1499,
    duration: "3-4 hours",
    rating: "4.8",
    icon: "🧹",
    description:
      "Complete home cleaning to make your living space fresh, hygienic and spotless.",
    includes: [
      "Living room cleaning",
      "Bedroom cleaning",
      "Floor sweeping and mopping",
      "Dusting of furniture",
      "Bathroom cleaning",
    ],
  },
  {
    id: 2,
    name: "Bathroom Cleaning",
    category: "Cleaning",
    price: 499,
    duration: "1 hour",
    rating: "4.9",
    icon: "🚿",
    description:
      "Professional bathroom cleaning to remove stains, dirt and germs.",
    includes: [
      "Toilet cleaning",
      "Tile and floor cleaning",
      "Washbasin cleaning",
      "Mirror cleaning",
    ],
  },
  {
    id: 3,
    name: "Kitchen Deep Cleaning",
    category: "Cleaning",
    price: 899,
    duration: "2 hours",
    rating: "4.7",
    icon: "🍽️",
    description:
      "Detailed kitchen cleaning for a cleaner and healthier cooking space.",
    includes: [
      "Countertop cleaning",
      "Sink cleaning",
      "Cabinet exterior cleaning",
      "Floor cleaning",
    ],
  },
  {
    id: 4,
    name: "Tap Repair",
    category: "Plumbing",
    price: 299,
    duration: "45 min",
    rating: "4.8",
    icon: "🔧",
    description:
      "Professional tap inspection and repair to fix leaks and common tap problems.",
    includes: ["Tap inspection", "Leakage checking", "Basic repair service"],
  },
  {
    id: 5,
    name: "Pipe Leakage Repair",
    category: "Plumbing",
    price: 499,
    duration: "1 hour",
    rating: "4.6",
    icon: "🚰",
    description:
      "Get help identifying and repairing common household pipe leakage issues.",
    includes: [
      "Leakage inspection",
      "Pipe condition checking",
      "Basic repair service",
    ],
  },
  {
    id: 6,
    name: "Fan Installation",
    category: "Electrical",
    price: 349,
    duration: "1 hour",
    rating: "4.7",
    icon: "💡",
    description: "Professional installation of household ceiling fans.",
    includes: [
      "Installation inspection",
      "Fan mounting",
      "Basic connection checking",
    ],
  },
  {
    id: 7,
    name: "AC Service",
    category: "Appliance",
    price: 599,
    duration: "1-2 hours",
    rating: "4.7",
    icon: "❄️",
    description: "Basic AC servicing to help maintain cooling performance.",
    includes: ["Filter cleaning", "Basic inspection", "Indoor unit cleaning"],
  },
  {
    id: 8,
    name: "Wall Painting",
    category: "Painting",
    price: 1999,
    duration: "4 hours",
    rating: "4.8",
    icon: "🎨",
    description:
      "Professional wall painting service to refresh your home interiors.",
    includes: ["Surface inspection", "Basic preparation", "Painting service"],
  },
];

export default function ServiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [quantity, setQuantity] = useState(1);

  const service = services.find((item) => item.id === Number(id));

  if (!service) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>Service not found</Text>
          <Text style={styles.mutedText}>
            This service is currently unavailable.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const total = service.price * quantity;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/services")
          }
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Service Details</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>{service.icon}</Text>
          <View style={styles.heroTag}>
            <Text style={styles.heroTagText}>Professional Service</Text>
          </View>
        </View>

        <Text style={styles.category}>{service.category}</Text>
        <Text style={styles.title}>{service.name}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>⭐ {service.rating} Rating</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.meta}>◷ {service.duration}</Text>
        </View>

        <View style={styles.priceCard}>
          <View>
            <Text style={styles.priceLabel}>Starting from</Text>
            <Text style={styles.price}>
              ₹{service.price.toLocaleString("en-IN")}
            </Text>
          </View>
          <Text style={styles.priceNote}>Per service</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About this service</Text>
          <Text style={styles.description}>{service.description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What's included</Text>

          {service.includes.map((item, index) => (
            <View key={index} style={styles.includeRow}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.includeText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select quantity</Text>

          <View style={styles.quantityRow}>
            <Text style={styles.quantityLabel}>Number of services</Text>

            <View style={styles.quantityControls}>
              <Pressable
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
                style={styles.quantityButton}
              >
                <Text style={styles.quantityButtonText}>−</Text>
              </Pressable>

              <Text style={styles.quantity}>{quantity}</Text>

              <Pressable
                onPress={() => setQuantity(quantity + 1)}
                style={styles.quantityButton}
              >
                <Text style={styles.quantityButtonText}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.summary}>
          <Text style={styles.sectionTitle}>Price summary</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.mutedText}>Service price</Text>
            <Text style={styles.summaryValue}>
              ₹{service.price.toLocaleString("en-IN")}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.mutedText}>Quantity</Text>
            <Text style={styles.summaryValue}>{quantity}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total amount</Text>
            <Text style={styles.totalPrice}>
              ₹{total.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Total amount</Text>
          <Text style={styles.bottomPrice}>
            ₹{total.toLocaleString("en-IN")}
          </Text>
        </View>

        <Pressable
          style={styles.bookButton}
          onPress={() =>
            router.push({
              pathname: "/booking",
              params: {
                serviceId: String(service.id),
                quantity: String(quantity),
              },
            })
          }
        >
          <Text style={styles.bookButtonText}>Book Now →</Text>
        </Pressable>
      </View>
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
  headerTitle: { fontSize: 19, fontWeight: "800", color: "#172B2A" },
  content: { padding: 20, paddingBottom: 30 },
  hero: {
    height: 190,
    backgroundColor: "#E5F3EF",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  heroEmoji: { fontSize: 85 },
  heroTag: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    position: "absolute",
    bottom: 13,
  },
  heroTagText: { color: "#087F75", fontSize: 11, fontWeight: "700" },
  category: { color: "#087F75", fontSize: 12, fontWeight: "700" },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 7,
  },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  meta: { color: "#66716D", fontSize: 12, fontWeight: "600" },
  dot: { color: "#A0AAA6", marginHorizontal: 10 },
  priceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 17,
    marginTop: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceLabel: { color: "#89928F", fontSize: 12 },
  price: { color: "#087F75", fontSize: 24, fontWeight: "800", marginTop: 4 },
  priceNote: { color: "#89928F", fontSize: 11 },
  section: { marginTop: 25 },
  sectionTitle: { color: "#172B2A", fontSize: 17, fontWeight: "800" },
  description: {
    color: "#77817D",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
  includeRow: { flexDirection: "row", alignItems: "center", marginTop: 13 },
  check: {
    color: "#087F75",
    fontSize: 16,
    fontWeight: "800",
    marginRight: 11,
  },
  includeText: { color: "#59645F", fontSize: 13 },
  quantityRow: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 14,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityLabel: { color: "#59645F", fontSize: 12 },
  quantityControls: { flexDirection: "row", alignItems: "center", gap: 15 },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#EAF5F2",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: { color: "#087F75", fontSize: 20, fontWeight: "700" },
  quantity: { color: "#172B2A", fontSize: 15, fontWeight: "800" },
  summary: {
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 16,
    marginTop: 25,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  mutedText: { color: "#89928F", fontSize: 12 },
  summaryValue: { color: "#59645F", fontSize: 12, fontWeight: "600" },
  separator: { height: 1, backgroundColor: "#EEF0EF", marginTop: 16 },
  totalLabel: { color: "#172B2A", fontSize: 14, fontWeight: "800" },
  totalPrice: { color: "#087F75", fontSize: 17, fontWeight: "800" },
  bottomBar: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#EEF0EF",
  },
  bottomLabel: { color: "#89928F", fontSize: 11 },
  bottomPrice: {
    color: "#172B2A",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 3,
  },
  bookButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 25,
    paddingVertical: 16,
    borderRadius: 13,
  },
  bookButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundTitle: { color: "#172B2A", fontSize: 20, fontWeight: "800" },
});
