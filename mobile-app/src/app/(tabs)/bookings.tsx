import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import {
  BookingRecord,
  BookingStatus,
  extractApiError,
  fetchBookings,
  formatBookingDate,
  formatCurrency,
  formatTime12,
} from "@/services/homeease";

type TabKey = "upcoming" | "completed" | "cancelled";

const STATUS_STYLES: Record<
  BookingStatus,
  { bg: string; text: string; label: string }
> = {
  pending: { bg: "#FFF5DF", text: "#B26A00", label: "Pending" },
  assigned: { bg: "#EAF0FF", text: "#1D4ED8", label: "Assigned" },
  in_progress: { bg: "#E5F5F2", text: "#087F75", label: "In Progress" },
  completed: { bg: "#E6F6EC", text: "#15803D", label: "Completed" },
  cancelled: { bg: "#FCECEC", text: "#B42318", label: "Cancelled" },
};

export default function BookingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("upcoming");
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const list = await fetchBookings();
      setBookings(list);
    } catch (err: any) {
      setError(
        extractApiError(err, "Unable to load your bookings. Please try again."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings]),
  );

  const grouped = useMemo(() => {
    const upcoming = bookings.filter((b) =>
      ["pending", "assigned", "in_progress"].includes(b.status),
    );
    const completed = bookings.filter((b) => b.status === "completed");
    const cancelled = bookings.filter((b) => b.status === "cancelled");
    return { upcoming, completed, cancelled };
  }, [bookings]);

  const currentList = grouped[activeTab];

  const emptyCopy: Record<
    TabKey,
    { emoji: string; heading: string; description: string }
  > = {
    upcoming: {
      emoji: "📅",
      heading: "No upcoming bookings",
      description: "Your scheduled and active service bookings will appear here.",
    },
    completed: {
      emoji: "✅",
      heading: "No completed bookings",
      description: "Services you have completed will appear here.",
    },
    cancelled: {
      emoji: "✕",
      heading: "No cancelled bookings",
      description: "Any cancelled bookings will appear here.",
    },
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Text style={styles.title}>My Bookings</Text>
      <Text style={styles.subtitle}>Manage your home service bookings</Text>

      <View style={styles.tabs}>
        {(["upcoming", "completed", "cancelled"] as TabKey[]).map((tab) => {
          const active = activeTab === tab;
          const label =
            tab === "upcoming"
              ? "Upcoming"
              : tab === "completed"
                ? "Completed"
                : "Cancelled";
          const count = grouped[tab].length;

          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabButton, active && styles.activeTabButton]}
            >
              <Text style={[styles.tabText, active && styles.activeTabText]}>
                {label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadBookings(true)}
            tintColor="#087F75"
          />
        }
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#087F75" />
            <Text style={styles.loadingText}>Loading bookings...</Text>
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.heading}>Unable to load bookings</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.ctaButton}
              onPress={() => loadBookings()}
            >
              <Text style={styles.ctaButtonText}>Try Again</Text>
            </Pressable>
          </View>
        ) : currentList.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emoji}>{emptyCopy[activeTab].emoji}</Text>
            <Text style={styles.heading}>{emptyCopy[activeTab].heading}</Text>
            <Text style={styles.description}>
              {emptyCopy[activeTab].description}
            </Text>
            {activeTab === "upcoming" && (
              <Pressable
                style={styles.ctaButton}
                onPress={() => router.push("/services")}
              >
                <Text style={styles.ctaButtonText}>Browse Services</Text>
              </Pressable>
            )}
          </View>
        ) : (
          currentList.map((booking) => {
            const badge = STATUS_STYLES[booking.status] ?? STATUS_STYLES.pending;
            const firstItem = booking.items?.[0];
            const extraItemsCount = Math.max(0, (booking.items?.length ?? 0) - 1);

            return (
              <Pressable
                key={booking.id}
                style={styles.card}
                onPress={() =>
                  router.push({
                    pathname: "/booking/[id]",
                    params: { id: String(booking.id) },
                  })
                }
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.reference}>
                    {booking.booking_reference}
                  </Text>
                  <View
                    style={[styles.statusBadge, { backgroundColor: badge.bg }]}
                  >
                    <Text style={[styles.statusText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <Text style={styles.serviceName}>
                  {firstItem?.service_name || "HomeEase Service"}
                  {extraItemsCount > 0 ? ` +${extraItemsCount} more` : ""}
                </Text>

                <Text style={styles.metaText}>
                  📅 {formatBookingDate(booking.booking_date)} ·{" "}
                  {formatTime12(booking.start_time)}
                </Text>

                {booking.professional?.name && (
                  <Text style={styles.metaText}>
                    👷 {booking.professional.name}
                  </Text>
                )}

                {booking.address && (
                  <Text style={styles.metaText} numberOfLines={1}>
                    📍 {booking.address.label}
                    {booking.address.city?.name
                      ? ` (${booking.address.city.name})`
                      : ""}
                  </Text>
                )}

                <View style={styles.cardFooter}>
                  <Text style={styles.price}>
                    {formatCurrency(booking.total_amount)}
                  </Text>
                  <View style={styles.footerRight}>
                    {booking.status === "completed" &&
                      (booking.review ? (
                        <Text style={styles.ratedTag}>
                          ★ {booking.review.rating}/5
                        </Text>
                      ) : (
                        <Text style={styles.rateTag}>Rate & Review</Text>
                      ))}
                    <Text style={styles.detailsLink}>View Details ›</Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FA", paddingHorizontal: 20 },
  title: { fontSize: 25, fontWeight: "800", color: "#172B2A", marginTop: 15 },
  subtitle: { fontSize: 13, color: "#89928F", marginTop: 7 },
  tabs: {
    flexDirection: "row",
    marginTop: 22,
    borderBottomWidth: 1,
    borderColor: "#E5EAE8",
    gap: 6,
  },
  tabButton: {
    flex: 1,
    paddingBottom: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  activeTabButton: {
    borderBottomColor: "#087F75",
  },
  tabText: { color: "#89928F", fontSize: 12, fontWeight: "600" },
  activeTabText: { color: "#087F75", fontWeight: "800" },
  listContent: {
    paddingTop: 18,
    paddingBottom: 28,
    flexGrow: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingTop: 60,
  },
  loadingText: { color: "#89928F", fontSize: 12, marginTop: 10 },
  emoji: { fontSize: 52 },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 16,
  },
  description: {
    fontSize: 13,
    color: "#89928F",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
  },
  errorText: {
    fontSize: 12,
    color: "#B42318",
    textAlign: "center",
    marginTop: 8,
  },
  ctaButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 11,
    marginTop: 18,
  },
  ctaButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reference: { fontSize: 12, fontWeight: "800", color: "#087F75" },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: "700" },
  serviceName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 10,
    marginBottom: 6,
  },
  metaText: {
    fontSize: 12,
    color: "#59645F",
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F3F2",
  },
  price: { fontSize: 15, fontWeight: "800", color: "#172B2A" },
  footerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  ratedTag: {
    fontSize: 11,
    fontWeight: "700",
    color: "#B26A00",
    backgroundColor: "#FFF5DF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rateTag: {
    fontSize: 11,
    fontWeight: "700",
    color: "#087F75",
    backgroundColor: "#E5F5F2",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  detailsLink: { fontSize: 12, fontWeight: "700", color: "#087F75" },
});
