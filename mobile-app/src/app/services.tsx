import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";

const categories = [
  "All",
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Painting",
  "Appliance",
  "Pest Control",
  "Carpentry",
];

const services = [
  {
    id: 1,
    name: "Full Home Cleaning",
    category: "Cleaning",
    price: 1499,
    duration: "3-4 hours",
    rating: "4.8",
    icon: "🧹",
  },
  {
    id: 2,
    name: "Bathroom Cleaning",
    category: "Cleaning",
    price: 499,
    duration: "1 hour",
    rating: "4.9",
    icon: "🚿",
  },
  {
    id: 3,
    name: "Kitchen Deep Cleaning",
    category: "Cleaning",
    price: 899,
    duration: "2 hours",
    rating: "4.7",
    icon: "🍽️",
  },
  {
    id: 4,
    name: "Tap Repair",
    category: "Plumbing",
    price: 299,
    duration: "45 min",
    rating: "4.8",
    icon: "🔧",
  },
  {
    id: 5,
    name: "Pipe Leakage Repair",
    category: "Plumbing",
    price: 499,
    duration: "1 hour",
    rating: "4.6",
    icon: "🚰",
  },
  {
    id: 6,
    name: "Fan Installation",
    category: "Electrical",
    price: 349,
    duration: "1 hour",
    rating: "4.7",
    icon: "💡",
  },
  {
    id: 7,
    name: "AC Service",
    category: "Appliance",
    price: 599,
    duration: "1-2 hours",
    rating: "4.7",
    icon: "❄️",
  },
  {
    id: 8,
    name: "Wall Painting",
    category: "Painting",
    price: 1999,
    duration: "4 hours",
    rating: "4.8",
    icon: "🎨",
  },
];

export default function ServicesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [selectedCategory, setSelectedCategory] = useState(
    params.category && categories.includes(params.category)
      ? params.category
      : "All",
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSelectedCategory(
      params.category && categories.includes(params.category)
        ? params.category
        : "All",
    );
  }, [params.category]);

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === "All" || service.category === selectedCategory;

      const matchesSearch = service.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, search]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(tabs)/index")
          }
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View>
          <Text style={styles.title}>Our Services</Text>
          <Text style={styles.subtitle}>
            Find the right service for your home
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          placeholder="Search services..."
          placeholderTextColor="#929B98"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        {categories.map((category) => (
          <Pressable
            key={category}
            onPress={() => setSelectedCategory(category)}
            style={[
              styles.categoryButton,
              selectedCategory === category && styles.activeCategory,
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category && styles.activeCategoryText,
              ]}
            >
              {category}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.serviceList}
      >
        <Text style={styles.resultText}>
          {filteredServices.length} services available
        </Text>

        {filteredServices.map((service) => (
          <Pressable
            key={service.id}
            style={styles.serviceCard}
            onPress={() => router.push(`/service/${service.id}`)}
          >
            <View style={styles.serviceImage}>
              <Text style={styles.serviceEmoji}>{service.icon}</Text>
            </View>

            <View style={styles.serviceInfo}>
              <Text style={styles.serviceCategory}>{service.category}</Text>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceMeta}>
                ⭐ {service.rating} · {service.duration}
              </Text>
              <Text style={styles.servicePrice}>
                ₹{service.price.toLocaleString("en-IN")}
              </Text>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}

        {filteredServices.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No services found</Text>
            <Text style={styles.emptyText}>
              Try another search or category.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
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
  title: { fontSize: 21, fontWeight: "800", color: "#172B2A" },
  subtitle: { fontSize: 12, color: "#89928F", marginTop: 4 },
  searchBox: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    marginHorizontal: 20,
    marginTop: 22,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  searchIcon: { fontSize: 25, color: "#89928F" },
  searchInput: { flex: 1, marginLeft: 10, color: "#172B2A" },
  categoryScroll: { flexGrow: 0, marginTop: 20, maxHeight: 43 },
  categoryContent: { paddingHorizontal: 20, gap: 9 },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
  },
  activeCategory: { backgroundColor: "#087F75" },
  categoryText: { color: "#66716D", fontSize: 12, fontWeight: "600" },
  activeCategoryText: { color: "#FFFFFF" },
  serviceList: { padding: 20, paddingBottom: 30 },
  resultText: {
    color: "#89928F",
    fontSize: 12,
    marginBottom: 13,
    fontWeight: "600",
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  serviceImage: {
    width: 78,
    height: 82,
    borderRadius: 13,
    backgroundColor: "#EAF5F2",
    alignItems: "center",
    justifyContent: "center",
  },
  serviceEmoji: { fontSize: 35 },
  serviceInfo: { flex: 1, marginLeft: 13 },
  serviceCategory: { color: "#087F75", fontSize: 10, fontWeight: "700" },
  serviceName: {
    color: "#172B2A",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 5,
  },
  serviceMeta: { color: "#89928F", fontSize: 11, marginTop: 6 },
  servicePrice: {
    color: "#172B2A",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 6,
  },
  arrow: { fontSize: 25, color: "#89928F", marginHorizontal: 5 },
  empty: { alignItems: "center", paddingTop: 65 },
  emptyIcon: { fontSize: 42 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 14,
  },
  emptyText: { fontSize: 12, color: "#89928F", marginTop: 7 },
});
