import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  BookingRecord,
  BookingStatus,
  cancelBooking,
  extractApiError,
  fetchBookingById,
  formatAddressSummary,
  formatBookingDate,
  formatCurrency,
  formatDuration,
  formatTime12,
  submitBookingReview,
} from "@/services/homeease";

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

export default function BookingDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [statusFeedback, setStatusFeedback] = useState("");

  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const loadBooking = useCallback(async () => {
    if (!id) {
      setError("Invalid booking ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const data = await fetchBookingById(id);
      setBooking(data);
    } catch (err: any) {
      setError(
        extractApiError(err, "Unable to load booking details. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/bookings");
    }
  };

  const canCancel =
    booking?.status === "pending" || booking?.status === "assigned";
  const canReview = booking?.status === "completed" && !booking?.review;

  const handleSubmitReview = async () => {
    if (!booking) return;
    try {
      setSubmittingReview(true);
      setReviewError("");
      const res = await submitBookingReview(booking.id, {
        rating,
        review: reviewText,
      });
      setBooking(res.booking);
      setReviewModalVisible(false);
      setReviewText("");
      setStatusFeedback(res.message);
    } catch (err: any) {
      setReviewError(
        extractApiError(err, "Unable to submit review. Please try again."),
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!booking) return;
    try {
      setCancelling(true);
      setCancelError("");
      const res = await cancelBooking(booking.id, cancelReason);
      setBooking(res.booking);
      setCancelModalVisible(false);
      setCancelReason("");
      setStatusFeedback(res.message);
    } catch (err: any) {
      setCancelError(
        extractApiError(err, "Unable to cancel booking. Please try again."),
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Booking Details</Text>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#087F75" />
          <Text style={styles.mutedText}>Loading booking details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !booking) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Booking Details</Text>
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>Booking unavailable</Text>
          <Text style={styles.errorMsg}>
            {error || "This booking could not be found."}
          </Text>
          <Pressable style={styles.retryBtn} onPress={loadBooking}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const badge = STATUS_STYLES[booking.status] ?? STATUS_STYLES.pending;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Booking Details</Text>
          <Text style={styles.headerSub}>{booking.booking_reference}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {!!statusFeedback && (
          <View style={styles.feedbackBox}>
            <Text style={styles.feedbackText}>{statusFeedback}</Text>
          </View>
        )}

        {/* Status Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.cardLabel}>Booking Status</Text>
              <Text style={styles.dateHeading}>
                {formatBookingDate(booking.booking_date)}
              </Text>
              <Text style={styles.timeText}>
                {formatTime12(booking.start_time)} –{" "}
                {formatTime12(booking.end_time)}
              </Text>
            </View>

            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.text }]}>
                  {badge.label}
                </Text>
              </View>
              <Text style={styles.paymentLabel}>
                Payment: {booking.payment_status.toUpperCase()}
              </Text>
            </View>
          </View>

          {booking.status === "cancelled" && !!booking.cancellation_reason && (
            <View style={styles.cancelInfoBox}>
              <Text style={styles.cancelInfoTitle}>Cancellation Reason</Text>
              <Text style={styles.cancelInfoText}>
                {booking.cancellation_reason}
              </Text>
            </View>
          )}
        </View>

        {/* Services Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Services Booked</Text>
          {(booking.items ?? []).map((item) => (
            <View key={item.id} style={styles.serviceRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.serviceName}>{item.service_name}</Text>
                <Text style={styles.serviceMeta}>
                  Qty {item.quantity} · {formatDuration(item.duration_minutes)}
                </Text>
              </View>
              <Text style={styles.servicePrice}>
                {formatCurrency(item.total_price)}
              </Text>
            </View>
          ))}
        </View>

        {/* Professional Card */}
        {booking.professional && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Service Professional</Text>
            <Text style={styles.primaryLine}>{booking.professional.name}</Text>
            {!!booking.professional.phone && (
              <Text style={styles.secondaryLine}>
                Phone: {booking.professional.phone}
              </Text>
            )}
            {!!booking.professional.rating && (
              <Text style={styles.secondaryLine}>
                Rating: ⭐ {booking.professional.rating}
              </Text>
            )}
          </View>
        )}

        {/* Address Card */}
        {booking.address && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Service Address</Text>
            <Text style={styles.primaryLine}>{booking.address.label}</Text>
            <Text style={styles.secondaryLine}>
              {formatAddressSummary(booking.address)}
            </Text>
            <Text style={styles.secondaryLine}>
              Contact: {booking.address.contact_name} (
              {booking.address.contact_phone})
            </Text>
          </View>
        )}

        {/* Customer Notes */}
        {!!booking.customer_notes && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Special Instructions</Text>
            <Text style={styles.secondaryLine}>{booking.customer_notes}</Text>
          </View>
        )}

        {/* Price Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Price Breakdown</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal</Text>
            <Text style={styles.priceValue}>
              {formatCurrency(booking.subtotal)}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Discount</Text>
            <Text style={styles.priceValue}>
              -{formatCurrency(booking.discount_amount)}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Tax</Text>
            <Text style={styles.priceValue}>
              {formatCurrency(booking.tax_amount)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(booking.total_amount)}
            </Text>
          </View>
        </View>

        {/* Rating & Review Card */}
        {booking.review && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your Rating & Review</Text>
            <Text style={styles.starsLine}>
              {"★".repeat(booking.review.rating)}
              {"☆".repeat(5 - booking.review.rating)} ({booking.review.rating}/5)
            </Text>
            {!!booking.review.review && (
              <Text style={styles.secondaryLine}>{booking.review.review}</Text>
            )}
          </View>
        )}

        {canReview && (
          <Pressable
            style={styles.reviewButton}
            onPress={() => {
              setRating(5);
              setReviewError("");
              setReviewModalVisible(true);
            }}
          >
            <Text style={styles.reviewButtonText}>★ Rate & Review Service</Text>
          </Pressable>
        )}

        {canCancel && (
          <Pressable
            style={styles.cancelButton}
            onPress={() => {
              setCancelError("");
              setCancelModalVisible(true);
            }}
          >
            <Text style={styles.cancelButtonText}>Cancel Booking</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Rate & Review Modal */}
      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate Your Experience</Text>
            <Text style={styles.modalSubtitle}>
              How was {booking.professional?.name || "your service"}?
            </Text>

            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setRating(value)}
                  style={styles.starButton}
                >
                  <Text
                    style={[
                      styles.starIcon,
                      value <= rating && styles.starIconActive,
                    ]}
                  >
                    ★
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={styles.reasonInput}
              placeholder="Share feedback about the service (optional)"
              placeholderTextColor="#929B98"
              multiline
              maxLength={1000}
              value={reviewText}
              onChangeText={setReviewText}
            />

            {!!reviewError && (
              <Text style={styles.modalError}>{reviewError}</Text>
            )}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.keepBtn}
                disabled={submittingReview}
                onPress={() => setReviewModalVisible(false)}
              >
                <Text style={styles.keepBtnText}>Close</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.submitReviewBtn,
                  submittingReview && { opacity: 0.6 },
                ]}
                disabled={submittingReview}
                onPress={handleSubmitReview}
              >
                {submittingReview ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmCancelText}>Submit Review</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        visible={cancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Booking?</Text>
            <Text style={styles.modalSubtitle}>
              Are you sure you want to cancel booking{" "}
              {booking.booking_reference}?
            </Text>

            <TextInput
              style={styles.reasonInput}
              placeholder="Reason for cancellation (optional)"
              placeholderTextColor="#929B98"
              multiline
              maxLength={500}
              value={cancelReason}
              onChangeText={setCancelReason}
            />

            {!!cancelError && (
              <Text style={styles.modalError}>{cancelError}</Text>
            )}

            <View style={styles.modalActions}>
              <Pressable
                style={styles.keepBtn}
                disabled={cancelling}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={styles.keepBtnText}>Keep Booking</Text>
              </Pressable>

              <Pressable
                style={[styles.confirmCancelBtn, cancelling && { opacity: 0.6 }]}
                disabled={cancelling}
                onPress={handleCancelBooking}
              >
                {cancelling ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmCancelText}>Yes, Cancel</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headerSub: { fontSize: 12, color: "#087F75", fontWeight: "700", marginTop: 2 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  mutedText: { fontSize: 12, color: "#89928F" },
  errorTitle: { fontSize: 18, fontWeight: "800", color: "#172B2A" },
  errorMsg: { fontSize: 12, color: "#B42318", textAlign: "center" },
  retryBtn: {
    backgroundColor: "#087F75",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 6,
  },
  retryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  content: { padding: 20, paddingBottom: 40 },
  feedbackBox: {
    backgroundColor: "#E5F5F2",
    borderRadius: 12,
    padding: 13,
    marginBottom: 14,
  },
  feedbackText: { color: "#087F75", fontSize: 13, fontWeight: "700" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardLabel: { fontSize: 11, color: "#89928F", fontWeight: "600" },
  dateHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 4,
  },
  timeText: { fontSize: 13, color: "#087F75", fontWeight: "700", marginTop: 3 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  paymentLabel: { fontSize: 10, color: "#7C858A", fontWeight: "700" },
  cancelInfoBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#FCECEC",
  },
  cancelInfoTitle: { fontSize: 11, fontWeight: "700", color: "#B42318" },
  cancelInfoText: { fontSize: 12, color: "#7A271A", marginTop: 4 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#172B2A",
    marginBottom: 10,
  },
  serviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  serviceName: { fontSize: 14, fontWeight: "700", color: "#172B2A" },
  serviceMeta: { fontSize: 12, color: "#89928F", marginTop: 3 },
  servicePrice: { fontSize: 14, fontWeight: "800", color: "#172B2A" },
  primaryLine: { fontSize: 14, fontWeight: "700", color: "#172B2A" },
  secondaryLine: {
    fontSize: 13,
    color: "#59645F",
    marginTop: 5,
    lineHeight: 19,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  priceLabel: { fontSize: 13, color: "#89928F" },
  priceValue: { fontSize: 13, color: "#45534F", fontWeight: "600" },
  divider: { height: 1, backgroundColor: "#EEF0EF", marginVertical: 12 },
  totalLabel: { fontSize: 15, fontWeight: "800", color: "#172B2A" },
  totalValue: { fontSize: 17, fontWeight: "800", color: "#087F75" },
  cancelButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F04438",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6,
  },
  cancelButtonText: { color: "#B42318", fontWeight: "800", fontSize: 14 },
  reviewButton: {
    backgroundColor: "#087F75",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6,
  },
  reviewButtonText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  starsLine: { fontSize: 16, fontWeight: "800", color: "#D97706" },
  starRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 14,
  },
  starButton: { padding: 4 },
  starIcon: { fontSize: 32, color: "#D5DDD9" },
  starIconActive: { color: "#F59E0B" },
  submitReviewBtn: {
    flex: 1,
    backgroundColor: "#087F75",
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 22,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#172B2A" },
  modalSubtitle: {
    fontSize: 13,
    color: "#59645F",
    marginTop: 8,
    lineHeight: 19,
  },
  reasonInput: {
    minHeight: 78,
    borderWidth: 1,
    borderColor: "#DDE5E2",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    fontSize: 13,
    color: "#172B2A",
    textAlignVertical: "top",
  },
  modalError: { color: "#B42318", fontSize: 12, marginTop: 10 },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  keepBtn: {
    flex: 1,
    backgroundColor: "#F2F5F4",
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: "center",
  },
  keepBtnText: { color: "#172B2A", fontWeight: "700", fontSize: 13 },
  confirmCancelBtn: {
    flex: 1,
    backgroundColor: "#D92D20",
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: "center",
  },
  confirmCancelText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
});
