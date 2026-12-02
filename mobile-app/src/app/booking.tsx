import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AddAddressModal } from "@/components/add-address-modal";
import {
  AvailableSlot,
  BookingRecord,
  CustomerAddress,
  ServiceItem,
  createBooking,
  extractApiError,
  extractFieldErrors,
  fetchAddresses,
  fetchAvailableSlots,
  fetchServiceById,
  formatAddressSummary,
  formatBookingDate,
  formatCurrency,
  formatDuration,
  formatTime12,
  getCategoryEmoji,
} from "@/services/homeease";

export default function BookingScreen() {
  const router = useRouter();
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const serviceID = Number(serviceId);

  const [service, setService] = useState<ServiceItem | null>(null);
  const [loadingService, setLoadingService] = useState(true);

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null);
  const [addressModalVisible, setAddressModalVisible] = useState(false);

  const [dates, setDates] = useState<Date[]>([]);
  const [selectedDate, setSelectedDate] = useState("");

  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [customerNotes, setCustomerNotes] = useState("");

  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState("");

  // Generate the next seven available booking dates.
  useEffect(() => {
    const nextDates = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      return date;
    });

    setDates(nextDates);
    setSelectedDate(formatDate(nextDates[0]));
  }, []);

  // Load selected service details.
  useEffect(() => {
    if (!serviceID) {
      setLoadingService(false);
      setError("No service selected.");
      return;
    }

    let active = true;
    const loadService = async () => {
      try {
        setLoadingService(true);
        const data = await fetchServiceById(serviceID);
        if (active) setService(data);
      } catch (err: any) {
        if (active) {
          setError(
            extractApiError(err, "Unable to load selected service details."),
          );
        }
      } finally {
        if (active) setLoadingService(false);
      }
    };

    loadService();
    return () => {
      active = false;
    };
  }, [serviceID]);

  // Load saved customer addresses.
  const loadAddresses = useCallback(async () => {
    try {
      setLoadingAddresses(true);
      const list = await fetchAddresses();
      setAddresses(list);

      setSelectedAddress((prev) => {
        if (prev && list.some((a) => a.id === prev)) return prev;
        const def = list.find((item) => item.is_default);
        return def?.id ?? list[0]?.id ?? null;
      });
    } catch (err: any) {
      setError(
        extractApiError(err, "Unable to load saved addresses. Please check login."),
      );
    } finally {
      setLoadingAddresses(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const selectedAddressData = useMemo(
    () => addresses.find((item) => item.id === selectedAddress) ?? null,
    [addresses, selectedAddress],
  );

  // Deduplicate slots by start_time since professionals are auto-assigned.
  const groupedSlots = useMemo(() => {
    const map = new Map<
      string,
      { start_time: string; end_time: string; count: number }
    >();
    for (const slot of slots) {
      const existing = map.get(slot.start_time);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slot.start_time, {
          start_time: slot.start_time,
          end_time: slot.end_time,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.start_time.localeCompare(b.start_time),
    );
  }, [slots]);

  // Load available slots whenever date or address changes.
  const loadSlots = useCallback(async () => {
    if (!selectedDate || !serviceID || !selectedAddressData) return;

    const cityId =
      selectedAddressData.city_id ?? selectedAddressData.city?.id;

    if (!cityId) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }

    setLoadingSlots(true);
    setSelectedSlot(null);
    setSlotsError("");

    try {
      const result = await fetchAvailableSlots({
        service_id: serviceID,
        city_id: cityId,
        date: selectedDate,
      });
      setSlots(result.slots);
    } catch (err: any) {
      setSlots([]);
      setSlotsError(
        extractApiError(err, "Unable to load available time slots."),
      );
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedDate, selectedAddressData, serviceID]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const handleBooking = async () => {
    const localErrors: Record<string, string> = {};
    if (!serviceID) localErrors.service_ids = "Invalid service selected.";
    if (!selectedAddress)
      localErrors.address_id = "Please select or add a service address.";
    if (!selectedDate) localErrors.booking_date = "Please select a booking date.";
    if (!selectedSlot)
      localErrors.start_time = "Please select an available time slot.";

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors)[0]);
      return;
    }

    setSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      const result = await createBooking({
        address_id: selectedAddress!,
        booking_date: selectedDate,
        start_time: selectedSlot!.start_time,
        service_ids: [serviceID],
        ...(customerNotes.trim()
          ? { customer_notes: customerNotes.trim() }
          : {}),
      });

      setConfirmationMessage(result.message);
      setConfirmedBooking(result.booking);
    } catch (err: any) {
      const apiFields = extractFieldErrors(err);
      setFieldErrors(apiFields);
      const message = extractApiError(
        err,
        "Booking could not be completed. Please try again.",
      );
      setError(message);

      // Refresh slots automatically when slot conflict (409) occurs.
      if (err?.response?.status === 409) {
        loadSlots();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.confirmContent}>
          <View style={styles.successCircle}>
            <Text style={styles.successCheck}>✓</Text>
          </View>

          <Text style={styles.confirmHeading}>Booking Created!</Text>
          <Text style={styles.confirmSubtext}>{confirmationMessage}</Text>

          <View style={styles.confirmCard}>
            <View style={styles.refRow}>
              <Text style={styles.refLabel}>Booking Reference</Text>
              <Text style={styles.refValue}>
                {confirmedBooking.booking_reference}
              </Text>
            </View>

            <View style={styles.badgeRow}>
              <View style={styles.statusBadge}>
                <Text style={styles.statusBadgeText}>
                  Status: {confirmedBooking.status.replace("_", " ").toUpperCase()}
                </Text>
              </View>
              <View style={styles.paymentBadge}>
                <Text style={styles.paymentBadgeText}>
                  Payment: {confirmedBooking.payment_status.toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <Text style={styles.detailGroupLabel}>Service</Text>
            {(confirmedBooking.items ?? []).map((item) => (
              <View key={item.id} style={styles.detailLine}>
                <Text style={styles.detailTitle}>{item.service_name}</Text>
                <Text style={styles.detailPrice}>
                  {formatCurrency(item.total_price)}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.infoPair}>
              <Text style={styles.infoLabel}>Date & Time</Text>
              <Text style={styles.infoValue}>
                {formatBookingDate(confirmedBooking.booking_date)} ·{" "}
                {formatTime12(confirmedBooking.start_time)} -{" "}
                {formatTime12(confirmedBooking.end_time)}
              </Text>
            </View>

            {confirmedBooking.professional?.name && (
              <View style={styles.infoPair}>
                <Text style={styles.infoLabel}>Assigned Professional</Text>
                <Text style={styles.infoValue}>
                  {confirmedBooking.professional.name}
                </Text>
              </View>
            )}

            <View style={styles.infoPair}>
              <Text style={styles.infoLabel}>Service Address</Text>
              <Text style={styles.infoValue}>
                {confirmedBooking.address?.label
                  ? `${confirmedBooking.address.label} — `
                  : ""}
                {formatAddressSummary(confirmedBooking.address)}
              </Text>
            </View>

            {!!confirmedBooking.customer_notes && (
              <View style={styles.infoPair}>
                <Text style={styles.infoLabel}>Your Notes</Text>
                <Text style={styles.infoValue}>
                  {confirmedBooking.customer_notes}
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.detailLine}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalAmount}>
                {formatCurrency(confirmedBooking.total_amount)}
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.primaryCta}
            onPress={() => router.replace("/(tabs)/bookings")}
          >
            <Text style={styles.primaryCtaText}>View My Bookings</Text>
          </Pressable>

          <Pressable
            style={styles.secondaryCta}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.secondaryCtaText}>Back to Home</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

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

        <View>
          <Text style={styles.headerTitle}>Book Your Service</Text>
          <Text style={styles.headerSubtitle}>
            Select your address, date, and time slot
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Selected service */}
        <View style={styles.serviceCard}>
          <View style={styles.serviceIcon}>
            <Text style={styles.serviceEmoji}>
              {getCategoryEmoji(
                service?.category?.name,
                service?.category?.icon,
              )}
            </Text>
          </View>

          {loadingService ? (
            <ActivityIndicator color="#087F75" />
          ) : (
            <View style={{ flex: 1 }}>
              <Text style={styles.serviceCategory}>
                {service?.category?.name || "Service"}
              </Text>
              <Text style={styles.serviceTitle}>
                {service?.name || `Service #${serviceID || ""}`}
              </Text>
              <Text style={styles.quantityText}>
                {service
                  ? `${formatDuration(service.duration_minutes)} · ${formatCurrency(service.price)}`
                  : "Loading details..."}
              </Text>
            </View>
          )}
        </View>

        {/* Address selection */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <View>
              <Text style={styles.sectionTitle}>1. Service Address</Text>
              <Text style={styles.sectionSubtitle}>
                Where should our professional visit?
              </Text>
            </View>

            <Pressable
              style={styles.addAddrBtn}
              onPress={() => setAddressModalVisible(true)}
            >
              <Text style={styles.addAddrBtnText}>+ Add New</Text>
            </Pressable>
          </View>

          {loadingAddresses ? (
            <ActivityIndicator color="#087F75" style={{ marginVertical: 12 }} />
          ) : addresses.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No saved addresses found.</Text>
              <Text style={styles.helperText}>
                Add a service address to view available time slots.
              </Text>
              <Pressable
                style={styles.inlineAddBtn}
                onPress={() => setAddressModalVisible(true)}
              >
                <Text style={styles.inlineAddBtnText}>+ Add Address</Text>
              </Pressable>
            </View>
          ) : (
            addresses.map((address) => {
              const active = selectedAddress === address.id;
              return (
                <Pressable
                  key={address.id}
                  onPress={() => {
                    setSelectedAddress(address.id);
                    setFieldErrors((prev) => ({ ...prev, address_id: "" }));
                  }}
                  style={[styles.addressCard, active && styles.selectedCard]}
                >
                  <View style={styles.addressIcon}>
                    <Text>📍</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.addressTitleRow}>
                      <Text style={styles.addressName}>{address.label}</Text>
                      {address.is_default && (
                        <View style={styles.defaultBadge}>
                          <Text style={styles.defaultBadgeText}>Default</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.addressText}>
                      {formatAddressSummary(address)}
                    </Text>
                    <Text style={styles.addressContact}>
                      {address.contact_name} · {address.contact_phone}
                    </Text>
                  </View>

                  <Text style={styles.radio}>{active ? "●" : "○"}</Text>
                </Pressable>
              );
            })
          )}
          {!!fieldErrors.address_id && (
            <Text style={styles.fieldError}>{fieldErrors.address_id}</Text>
          )}
        </View>

        {/* Date selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Select Date</Text>
          <Text style={styles.sectionSubtitle}>
            Choose your preferred booking date
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateList}
          >
            {dates.map((date) => {
              const value = formatDate(date);
              const active = selectedDate === value;

              return (
                <Pressable
                  key={value}
                  onPress={() => {
                    setSelectedDate(value);
                    setFieldErrors((prev) => ({ ...prev, booking_date: "" }));
                  }}
                  style={[styles.dateCard, active && styles.activeDate]}
                >
                  <Text
                    style={[styles.dayText, active && styles.activeDateText]}
                  >
                    {date.toLocaleDateString("en-IN", { weekday: "short" })}
                  </Text>
                  <Text
                    style={[styles.dateNumber, active && styles.activeDateText]}
                  >
                    {date.getDate()}
                  </Text>
                  <Text
                    style={[styles.monthText, active && styles.activeDateText]}
                  >
                    {date.toLocaleDateString("en-IN", { month: "short" })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {!!fieldErrors.booking_date && (
            <Text style={styles.fieldError}>{fieldErrors.booking_date}</Text>
          )}
        </View>

        {/* Time slot selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Available Time Slots</Text>
          <Text style={styles.sectionSubtitle}>Select a convenient time</Text>

          {!selectedAddressData ? (
            <View style={styles.emptyCard}>
              <Text style={styles.helperText}>
                Select or add an address to view available slots.
              </Text>
            </View>
          ) : loadingSlots ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator color="#087F75" />
              <Text style={styles.helperText}>Checking slot availability...</Text>
            </View>
          ) : slotsError ? (
            <View style={styles.emptyCard}>
              <Text style={styles.errorText}>{slotsError}</Text>
              <Pressable style={styles.inlineAddBtn} onPress={loadSlots}>
                <Text style={styles.inlineAddBtnText}>Retry Slots</Text>
              </Pressable>
            </View>
          ) : groupedSlots.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No available slots for this date.
              </Text>
              <Text style={styles.helperText}>
                Professionals are available Mon–Sat, 9 AM–6 PM. Try another date.
              </Text>
            </View>
          ) : (
            <View style={styles.slotGrid}>
              {groupedSlots.map((slot) => {
                const active = selectedSlot?.start_time === slot.start_time;

                return (
                  <Pressable
                    key={slot.start_time}
                    onPress={() => {
                      setSelectedSlot({
                        professional_id: 0,
                        professional_name: "Auto-assigned",
                        start_time: slot.start_time,
                        end_time: slot.end_time,
                      });
                      setFieldErrors((prev) => ({
                        ...prev,
                        start_time: "",
                        professional_id: "",
                      }));
                    }}
                    style={[styles.slotCard, active && styles.activeSlot]}
                  >
                    <Text
                      style={[styles.slotTime, active && styles.activeDateText]}
                    >
                      {formatTime12(slot.start_time)}
                    </Text>
                    <Text
                      style={[
                        styles.slotEndTime,
                        active && styles.activeDateText,
                      ]}
                    >
                      Ends {formatTime12(slot.end_time)}
                    </Text>
                    <Text
                      style={[
                        styles.slotProfessional,
                        active && styles.activeDateText,
                      ]}
                      numberOfLines={1}
                    >
                      {slot.count}{" "}
                      {slot.count === 1 ? "pro available" : "pros available"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {!!fieldErrors.start_time && (
            <Text style={styles.fieldError}>{fieldErrors.start_time}</Text>
          )}
        </View>

        {/* Customer notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Special Instructions (Optional)</Text>
          <Text style={styles.sectionSubtitle}>
            Share entry instructions or service notes
          </Text>

          <TextInput
            style={styles.notesInput}
            placeholder="e.g., Call on arrival, gate code #1234..."
            placeholderTextColor="#929B98"
            multiline
            maxLength={1000}
            value={customerNotes}
            onChangeText={setCustomerNotes}
          />
          {!!fieldErrors.customer_notes && (
            <Text style={styles.fieldError}>{fieldErrors.customer_notes}</Text>
          )}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Booking action */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Total amount</Text>
          <Text style={styles.bottomValue}>
            {service ? formatCurrency(service.price) : "—"}
          </Text>
        </View>

        <Pressable
          onPress={handleBooking}
          disabled={submitting || loadingSlots || !selectedSlot || !selectedAddress}
          style={[
            styles.confirmButton,
            (submitting || !selectedSlot || !selectedAddress) &&
              styles.disabledButton,
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmText}>Confirm Booking →</Text>
          )}
        </Pressable>
      </View>

      <AddAddressModal
        visible={addressModalVisible}
        onClose={() => setAddressModalVisible(false)}
        onCreated={(newAddr) => {
          setAddressModalVisible(false);
          setAddresses((prev) => [newAddr, ...prev]);
          setSelectedAddress(newAddr.id);
          setFieldErrors((prev) => ({ ...prev, address_id: "" }));
        }}
      />
    </SafeAreaView>
  );
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#172B2A" },
  headerSubtitle: { fontSize: 11, color: "#89928F", marginTop: 4 },
  content: { padding: 20, paddingBottom: 35 },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF5F2",
    borderRadius: 16,
    padding: 15,
  },
  serviceIcon: {
    width: 55,
    height: 55,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  serviceEmoji: { fontSize: 27 },
  serviceCategory: { fontSize: 10, fontWeight: "700", color: "#087F75" },
  serviceTitle: { fontSize: 15, fontWeight: "800", color: "#172B2A", marginTop: 2 },
  quantityText: { fontSize: 12, color: "#45534F", marginTop: 4, fontWeight: "600" },
  section: { marginTop: 25 },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#172B2A" },
  sectionSubtitle: {
    fontSize: 12,
    color: "#89928F",
    marginTop: 5,
    marginBottom: 13,
  },
  addAddrBtn: {
    backgroundColor: "#E5F5F2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addAddrBtnText: {
    color: "#087F75",
    fontSize: 12,
    fontWeight: "700",
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  selectedCard: { borderColor: "#087F75", backgroundColor: "#F1FAF7" },
  addressIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EAF5F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },
  addressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addressName: { fontSize: 13, fontWeight: "800", color: "#172B2A" },
  defaultBadge: {
    backgroundColor: "#E5F5F2",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  defaultBadgeText: { color: "#087F75", fontSize: 10, fontWeight: "700" },
  addressText: { fontSize: 12, color: "#45534F", marginTop: 4, lineHeight: 17 },
  addressContact: { fontSize: 11, color: "#89928F", marginTop: 4 },
  radio: { color: "#087F75", fontSize: 20, marginLeft: 8 },
  dateList: { gap: 10, paddingVertical: 3 },
  dateCard: {
    width: 65,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  activeDate: { backgroundColor: "#087F75", borderColor: "#087F75" },
  dayText: { fontSize: 11, color: "#89928F", fontWeight: "600" },
  dateNumber: {
    fontSize: 20,
    color: "#172B2A",
    fontWeight: "800",
    marginVertical: 5,
  },
  monthText: { fontSize: 11, color: "#89928F" },
  activeDateText: { color: "#FFFFFF" },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slotCard: {
    width: "48%",
    padding: 13,
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  activeSlot: { backgroundColor: "#087F75", borderColor: "#087F75" },
  slotTime: { color: "#172B2A", fontWeight: "800", fontSize: 13 },
  slotEndTime: { color: "#66716D", fontSize: 10, marginTop: 2 },
  slotProfessional: { color: "#89928F", fontSize: 11, marginTop: 6, fontWeight: "600" },
  notesInput: {
    minHeight: 80,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EEF0EF",
    padding: 14,
    fontSize: 13,
    color: "#172B2A",
    textAlignVertical: "top",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    padding: 18,
    alignItems: "center",
  },
  emptyText: { color: "#59645F", fontWeight: "700", fontSize: 13 },
  helperText: {
    color: "#89928F",
    fontSize: 11,
    marginTop: 6,
    textAlign: "center",
  },
  inlineAddBtn: {
    backgroundColor: "#087F75",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  inlineAddBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  fieldError: { color: "#B42318", fontSize: 11, marginTop: 6 },
  errorBox: {
    backgroundColor: "#FCECEC",
    borderRadius: 10,
    padding: 13,
    marginTop: 20,
  },
  errorText: { color: "#B42318", fontSize: 12 },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 13,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#EEF0EF",
  },
  bottomLabel: { color: "#89928F", fontSize: 10 },
  bottomValue: {
    color: "#172B2A",
    fontWeight: "800",
    fontSize: 17,
    marginTop: 3,
  },
  confirmButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 13,
  },
  disabledButton: { opacity: 0.5 },
  confirmText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  confirmContent: {
    padding: 24,
    paddingTop: 36,
    alignItems: "center",
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E5F5F2",
    alignItems: "center",
    justifyContent: "center",
  },
  successCheck: {
    fontSize: 34,
    color: "#087F75",
    fontWeight: "800",
  },
  confirmHeading: {
    fontSize: 24,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 16,
  },
  confirmSubtext: {
    fontSize: 13,
    color: "#59645F",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
  },
  confirmCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  refRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  refLabel: { fontSize: 12, color: "#89928F" },
  refValue: { fontSize: 14, fontWeight: "800", color: "#087F75" },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  statusBadge: {
    backgroundColor: "#EAF5F2",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 10, fontWeight: "700", color: "#087F75" },
  paymentBadge: {
    backgroundColor: "#FFF5DF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  paymentBadgeText: { fontSize: 10, fontWeight: "700", color: "#B26A00" },
  divider: { height: 1, backgroundColor: "#EEF0EF", marginVertical: 14 },
  detailGroupLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#89928F",
    marginBottom: 8,
  },
  detailLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  detailTitle: { fontSize: 14, fontWeight: "700", color: "#172B2A" },
  detailPrice: { fontSize: 14, fontWeight: "800", color: "#172B2A" },
  infoPair: { marginBottom: 10 },
  infoLabel: { fontSize: 11, color: "#89928F" },
  infoValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#172B2A",
    marginTop: 3,
    lineHeight: 18,
  },
  totalLabel: { fontSize: 14, fontWeight: "800", color: "#172B2A" },
  totalAmount: { fontSize: 18, fontWeight: "800", color: "#087F75" },
  primaryCta: {
    width: "100%",
    backgroundColor: "#087F75",
    paddingVertical: 16,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 22,
  },
  primaryCtaText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  secondaryCta: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    paddingVertical: 15,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#DCE4E1",
  },
  secondaryCtaText: { color: "#172B2A", fontWeight: "700", fontSize: 14 },
});
