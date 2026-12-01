import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import api from "@/services/api";

type Address = {
  id: number;
  name?: string;
  address?: string;
  full_address?: string;
  city_id?: number;
  city?: {
    id: number;
    name?: string;
  };
  is_default?: boolean;
};

type Slot = {
  professional_id: number;
  professional_name: string;
  start_time: string;
  end_time?: string;
};

type Professional = {
  id: number;
  name?: string;
  slots?: any[];
  available_slots?: any[];
};

export default function BookingScreen() {
  const router = useRouter();

  const { serviceId, quantity } = useLocalSearchParams<{
    serviceId: string;
    quantity?: string;
  }>();

  const serviceID = Number(serviceId);
  const serviceQuantity = Math.max(1, Number(quantity) || 1);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null);

  const [dates, setDates] = useState<Date[]>([]);
  const [selectedDate, setSelectedDate] = useState("");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  // Load saved customer addresses.
  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const response = await api.get("/addresses");
        const payload = response.data;

        const list = Array.isArray(payload)
          ? payload
          : (payload.data ?? payload.addresses ?? []);

        setAddresses(list);

        const defaultAddress = list.find((item: Address) => item.is_default);

        if (defaultAddress) {
          setSelectedAddress(defaultAddress.id);
        } else if (list.length > 0) {
          setSelectedAddress(list[0].id);
        }
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
            "Unable to load addresses. Please check your login.",
        );
      } finally {
        setLoadingAddresses(false);
      }
    };

    loadAddresses();
  }, []);

  const selectedAddressData = useMemo(
    () => addresses.find((item) => item.id === selectedAddress),
    [addresses, selectedAddress],
  );

  // Load slots whenever the selected date or address changes.
  useEffect(() => {
    if (!selectedDate || !serviceID || !selectedAddressData) return;

    const cityId = selectedAddressData.city_id ?? selectedAddressData.city?.id;

    if (!cityId) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }

    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot(null);
      setError("");

      try {
        const response = await api.get("/available-slots", {
          params: {
            service_id: serviceID,
            city_id: cityId,
            date: selectedDate,
          },
        });

        const payload = response.data;
        const professionals: Professional[] = Array.isArray(payload)
          ? payload
          : (payload.professionals ?? payload.data ?? []);

        // Convert each professional's slots into selectable time slots.
        const formattedSlots: Slot[] = [];

        professionals.forEach((professional: any) => {
          const professionalSlots =
            professional.slots ?? professional.available_slots ?? [];

          professionalSlots.forEach((slot: any) => {
            formattedSlots.push({
              professional_id: slot.professional_id ?? professional.id,
              professional_name: professional.name ?? "Service Professional",
              start_time: slot.start_time ?? slot.time,
              end_time: slot.end_time,
            });
          });
        });

        setSlots(formattedSlots);
      } catch (err: any) {
        setSlots([]);
        setError(
          err.response?.data?.message || "Unable to load available time slots.",
        );
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [selectedDate, selectedAddressData, serviceID]);

  const handleBooking = async () => {
    if (!selectedAddress) {
      setError("Please select a service address.");
      return;
    }

    if (!selectedSlot) {
      setError("Please select an available time slot.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await api.post("/bookings", {
        professional_id: selectedSlot.professional_id,
        address_id: selectedAddress,
        booking_date: selectedDate,
        start_time: selectedSlot.start_time,
        service_ids: Array(serviceQuantity).fill(serviceID),
      });

      router.replace("/(tabs)/bookings");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Booking could not be completed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View>
          <Text style={styles.headerTitle}>Book Your Service</Text>
          <Text style={styles.headerSubtitle}>
            Select your preferred date and time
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
            <Text style={styles.serviceEmoji}>🏠</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.serviceTitle}>Selected Service</Text>
            <Text style={styles.serviceSubtitle}>
              Service #{serviceID || "Not selected"}
            </Text>
            <Text style={styles.quantityText}>Quantity: {serviceQuantity}</Text>
          </View>
        </View>

        {/* Address selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Service Address</Text>
          <Text style={styles.sectionSubtitle}>
            Where should our professional visit?
          </Text>

          {loadingAddresses ? (
            <ActivityIndicator color="#087F75" />
          ) : addresses.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No saved addresses found.</Text>
              <Text style={styles.helperText}>
                Add an address to your account before booking.
              </Text>
            </View>
          ) : (
            addresses.map((address) => (
              <Pressable
                key={address.id}
                onPress={() => setSelectedAddress(address.id)}
                style={[
                  styles.addressCard,
                  selectedAddress === address.id && styles.selectedCard,
                ]}
              >
                <View style={styles.addressIcon}>
                  <Text>📍</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.addressName}>
                    {address.name || "Saved Address"}
                  </Text>
                  <Text style={styles.addressText}>
                    {address.full_address || address.address}
                  </Text>
                </View>

                <Text style={styles.radio}>
                  {selectedAddress === address.id ? "●" : "○"}
                </Text>
              </Pressable>
            ))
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
                  onPress={() => setSelectedDate(value)}
                  style={[styles.dateCard, active && styles.activeDate]}
                >
                  <Text
                    style={[styles.dayText, active && styles.activeDateText]}
                  >
                    {date.toLocaleDateString("en-IN", {
                      weekday: "short",
                    })}
                  </Text>

                  <Text
                    style={[styles.dateNumber, active && styles.activeDateText]}
                  >
                    {date.getDate()}
                  </Text>

                  <Text
                    style={[styles.monthText, active && styles.activeDateText]}
                  >
                    {date.toLocaleDateString("en-IN", {
                      month: "short",
                    })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Time slot selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Available Time Slots</Text>
          <Text style={styles.sectionSubtitle}>Select a convenient time</Text>

          {!selectedAddressData ? (
            <Text style={styles.helperText}>
              Select an address to view available slots.
            </Text>
          ) : loadingSlots ? (
            <ActivityIndicator color="#087F75" />
          ) : slots.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No available slots for this date.
              </Text>
              <Text style={styles.helperText}>Please try another date.</Text>
            </View>
          ) : (
            <View style={styles.slotGrid}>
              {slots.map((slot, index) => {
                const active =
                  selectedSlot?.professional_id === slot.professional_id &&
                  selectedSlot?.start_time === slot.start_time;

                return (
                  <Pressable
                    key={`${slot.professional_id}-${slot.start_time}-${index}`}
                    onPress={() => setSelectedSlot(slot)}
                    style={[styles.slotCard, active && styles.activeSlot]}
                  >
                    <Text
                      style={[styles.slotTime, active && styles.activeDateText]}
                    >
                      {slot.start_time}
                    </Text>
                    <Text
                      style={[
                        styles.slotProfessional,
                        active && styles.activeDateText,
                      ]}
                    >
                      {slot.professional_name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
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
          <Text style={styles.bottomLabel}>Service quantity</Text>
          <Text style={styles.bottomValue}>{serviceQuantity}</Text>
        </View>

        <Pressable
          onPress={handleBooking}
          disabled={submitting || loadingSlots || !selectedSlot}
          style={[
            styles.confirmButton,
            (submitting || !selectedSlot) && styles.disabledButton,
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmText}>Confirm Booking →</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// Format dates using the local calendar date.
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
  serviceTitle: { fontSize: 14, fontWeight: "800", color: "#172B2A" },
  serviceSubtitle: { fontSize: 12, color: "#087F75", marginTop: 4 },
  quantityText: { fontSize: 11, color: "#89928F", marginTop: 4 },
  section: { marginTop: 27 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: "#172B2A" },
  sectionSubtitle: {
    fontSize: 12,
    color: "#89928F",
    marginTop: 5,
    marginBottom: 13,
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
  addressName: { fontSize: 13, fontWeight: "800", color: "#172B2A" },
  addressText: { fontSize: 11, color: "#89928F", marginTop: 5 },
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
  slotProfessional: { color: "#89928F", fontSize: 10, marginTop: 5 },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    padding: 17,
    alignItems: "center",
  },
  emptyText: { color: "#59645F", fontWeight: "700", fontSize: 13 },
  helperText: { color: "#89928F", fontSize: 11, marginTop: 6 },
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
});
