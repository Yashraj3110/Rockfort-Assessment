import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ServiceItem,
  extractApiError,
  fetchServiceById,
  formatCurrency,
  formatDuration,
  getCategoryEmoji,
} from "@/services/homeease";

export default function ServiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [service, setService] = useState<ServiceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadService = useCallback(async () => {
    if (!id) {
      setError("Invalid service ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const data = await fetchServiceById(id);
      setService(data);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setService(null);
        setError("");
      } else {
        setError(
          extractApiError(err, "Unable to load service details. Please try again."),
        );
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/services");
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Service Details</Text>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#087F75" />
          <Text style={styles.mutedText}>Loading service details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Service Details</Text>
        </View>
        <View style={styles.centered}>
          <Text style={styles.notFoundTitle}>Unable to load service</Text>
          <Text style={styles.mutedText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={loadService}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Service Details</Text>
        </View>
        <View style={styles.centered}>
          <Text style={styles.notFoundTitle}>Service not found</Text>
          <Text style={styles.mutedText}>
            This service is currently unavailable.
          </Text>
          <Pressable style={styles.retryButton} onPress={handleBack}>
            <Text style={styles.retryText}>Browse Services</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const categoryName = service.category?.name || "Home Service";
  const formattedPrice = formatCurrency(service.price);
  const formattedDuration = formatDuration(service.duration_minutes);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Service Details</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          {service.image ? (
            <Image
              source={{ uri: service.image }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.heroEmoji}>
              {getCategoryEmoji(categoryName, service.category?.icon)}
            </Text>
          )}
          <View style={styles.heroTag}>
            <Text style={styles.heroTagText}>
              {service.is_featured ? "★ Featured Service" : "Verified Service"}
            </Text>
          </View>
        </View>

        <Text style={styles.category}>{categoryName}</Text>
        <Text style={styles.title}>{service.name}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>⏱ {formattedDuration}</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.meta}>
            {service.is_active ? "Available Now" : "Unavailable"}
          </Text>
        </View>

        <View style={styles.priceCard}>
          <View>
            <Text style={styles.priceLabel}>Service price</Text>
            <Text style={styles.price}>{formattedPrice}</Text>
          </View>
          <View style={styles.durationBadge}>
            <Text style={styles.durationBadgeText}>{formattedDuration}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About this service</Text>
          <Text style={styles.description}>
            {service.description ||
              "Professional home service delivered by verified HomeEase specialists."}
          </Text>
        </View>

        <View style={styles.summary}>
          <Text style={styles.sectionTitle}>Service Overview</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.mutedText}>Category</Text>
            <Text style={styles.summaryValue}>{categoryName}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.mutedText}>Estimated duration</Text>
            <Text style={styles.summaryValue}>{formattedDuration}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total amount</Text>
            <Text style={styles.totalPrice}>{formattedPrice}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Total amount</Text>
          <Text style={styles.bottomPrice}>{formattedPrice}</Text>
        </View>

        <Pressable
          style={styles.bookButton}
          onPress={() =>
            router.push({
              pathname: "/booking",
              params: { serviceId: String(service.id) },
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
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  content: { padding: 20, paddingBottom: 30 },
  hero: {
    height: 190,
    backgroundColor: "#E5F3EF",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: "100%",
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
  durationBadge: {
    backgroundColor: "#EAF5F2",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  durationBadgeText: { color: "#087F75", fontSize: 12, fontWeight: "700" },
  section: { marginTop: 25 },
  sectionTitle: { color: "#172B2A", fontSize: 17, fontWeight: "800" },
  description: {
    color: "#59645F",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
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
  mutedText: { color: "#89928F", fontSize: 12, textAlign: "center" },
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
  notFoundTitle: { color: "#172B2A", fontSize: 19, fontWeight: "800" },
  retryButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  retryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
});
