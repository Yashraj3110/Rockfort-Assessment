import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  City,
  ServiceCategory,
  ServiceItem,
  extractApiError,
  fetchCategories,
  fetchCities,
  fetchServices,
  formatCurrency,
  formatDuration,
  getCategoryColor,
  getCategoryEmoji,
} from "@/services/homeease";

export default function HomeScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [cityModalVisible, setCityModalVisible] = useState(false);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadHomeData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");

      const [cityList, categoryList, featuredServices] = await Promise.all([
        fetchCities().catch(() => [] as City[]),
        fetchCategories(),
        fetchServices({ featured: true, per_page: 20 }),
      ]);

      setCities(cityList);
      setSelectedCity((prev) => {
        if (prev && cityList.some((c) => c.id === prev.id)) return prev;
        return cityList[0] ?? null;
      });
      setCategories(categoryList);

      if (featuredServices.length > 0) {
        setServices(featuredServices);
      } else {
        const allServices = await fetchServices({ per_page: 20 });
        setServices(allServices);
      }
    } catch (err: any) {
      setError(
        extractApiError(err, "Unable to load home data. Please try again."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (service) =>
        service.name.toLowerCase().includes(q) ||
        (service.description || "").toLowerCase().includes(q) ||
        (service.category?.name || "").toLowerCase().includes(q),
    );
  }, [services, search]);

  const visibleCategories = useMemo(() => categories.slice(0, 7), [categories]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHomeData(true)}
            tintColor="#087F75"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good afternoon 👋</Text>
            <Text style={styles.userName}>What do you need today?</Text>

            <Pressable
              style={styles.location}
              onPress={() => cities.length > 0 && setCityModalVisible(true)}
            >
              <Text style={styles.locationIcon}>📍</Text>
              <Text style={styles.locationText}>
                {selectedCity
                  ? `${selectedCity.name}, ${selectedCity.state}`
                  : "Select city"}
              </Text>
              {cities.length > 0 && <Text style={styles.chevron}>⌄</Text>}
            </Pressable>
          </View>

          <Pressable
            style={styles.notification}
            onPress={() => router.push("/(tabs)/bookings")}
          >
            <Text style={styles.notificationIcon}>🔔</Text>
            <View style={styles.notificationDot} />
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            placeholder="Search for services..."
            placeholderTextColor="#92999E"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            onSubmitEditing={() => {
              if (search.trim()) {
                router.push({
                  pathname: "/services",
                  params: { search: search.trim() },
                });
              }
            }}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch("")}>
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => router.push("/services")}>
              <Text style={styles.filterIcon}>☷</Text>
            </Pressable>
          )}
        </View>

        {/* Promotional Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTag}>SPECIAL OFFER</Text>
            <Text style={styles.bannerTitle}>
              A cleaner home,{"\n"}a happier you!
            </Text>
            <Text style={styles.bannerSubtitle}>
              Get 20% off on your first booking
            </Text>

            <Pressable
              style={styles.bannerButton}
              onPress={() => router.push("/services")}
            >
              <Text style={styles.bannerButtonText}>Book now →</Text>
            </Pressable>
          </View>

          <Text style={styles.bannerIllustration}>🏠</Text>
          <Text style={styles.bannerSparkle}>✨</Text>
        </View>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color="#087F75" />
            <Text style={styles.stateText}>Loading services & categories...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load catalogue</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => loadHomeData()}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Categories */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Explore Categories</Text>
                <Pressable onPress={() => router.push("/services")}>
                  <Text style={styles.seeAll}>See all →</Text>
                </Pressable>
              </View>

              {visibleCategories.length === 0 ? (
                <Text style={styles.emptyText}>No categories available.</Text>
              ) : (
                <View style={styles.categoryGrid}>
                  {visibleCategories.map((category, index) => (
                    <Pressable
                      key={category.id}
                      style={styles.categoryItem}
                      onPress={() =>
                        router.push({
                          pathname: "/services",
                          params: {
                            categoryId: String(category.id),
                            category: category.name,
                          },
                        })
                      }
                    >
                      <View
                        style={[
                          styles.categoryIconBox,
                          { backgroundColor: getCategoryColor(index) },
                        ]}
                      >
                        <Text style={styles.categoryEmoji}>
                          {getCategoryEmoji(category.name, category.icon)}
                        </Text>
                      </View>
                      <Text style={styles.categoryName} numberOfLines={2}>
                        {category.name}
                      </Text>
                    </Pressable>
                  ))}

                  <Pressable
                    style={styles.categoryItem}
                    onPress={() => router.push("/services")}
                  >
                    <View
                      style={[
                        styles.categoryIconBox,
                        { backgroundColor: "#EEEEF0" },
                      ]}
                    >
                      <Text style={styles.categoryEmoji}>➕</Text>
                    </View>
                    <Text style={styles.categoryName}>More</Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Popular Services */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Popular Services</Text>
                  <Text style={styles.sectionSubtitle}>
                    Services loved by customers
                  </Text>
                </View>

                <Pressable onPress={() => router.push("/services")}>
                  <Text style={styles.seeAll}>See all →</Text>
                </Pressable>
              </View>

              {filteredServices.map((service) => {
                const categoryName = service.category?.name || "Service";
                return (
                  <Pressable
                    key={service.id}
                    style={styles.serviceCard}
                    onPress={() => router.push(`/service/${service.id}`)}
                  >
                    <View style={styles.serviceImage}>
                      <Text style={styles.serviceEmoji}>
                        {getCategoryEmoji(categoryName, service.category?.icon)}
                      </Text>
                    </View>

                    <View style={styles.serviceInfo}>
                      <Text style={styles.serviceCategory}>{categoryName}</Text>
                      <Text style={styles.serviceName}>{service.name}</Text>

                      <Text style={styles.serviceMeta}>
                        ⏱ {formatDuration(service.duration_minutes)}
                      </Text>

                      <Text style={styles.servicePrice}>
                        {formatCurrency(service.price)}
                      </Text>
                    </View>

                    <Pressable
                      style={styles.addButton}
                      onPress={() => router.push(`/service/${service.id}`)}
                    >
                      <Text style={styles.addButtonText}>+</Text>
                    </Pressable>
                  </Pressable>
                );
              })}

              {filteredServices.length === 0 && (
                <Text style={styles.emptyText}>
                  No matching services found.
                </Text>
              )}
            </View>
          </>
        )}

        <View style={{ height: 25 }} />
      </ScrollView>

      {/* City Picker Modal */}
      <Modal
        visible={cityModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCityModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setCityModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Select Service City</Text>
            {cities.map((city) => {
              const active = selectedCity?.id === city.id;
              return (
                <Pressable
                  key={city.id}
                  style={[styles.cityOption, active && styles.cityOptionActive]}
                  onPress={() => {
                    setSelectedCity(city);
                    setCityModalVisible(false);
                  }}
                >
                  <View>
                    <Text style={styles.cityName}>{city.name}</Text>
                    <Text style={styles.cityState}>{city.state}</Text>
                  </View>
                  <Text style={styles.cityCheck}>{active ? "✓" : ""}</Text>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F9FA",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greeting: {
    fontSize: 14,
    color: "#7C858A",
  },
  userName: {
    fontSize: 21,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 5,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  locationIcon: {
    fontSize: 15,
  },
  locationText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#435653",
    marginLeft: 5,
  },
  chevron: {
    color: "#087F75",
    marginLeft: 7,
    fontSize: 17,
  },
  notification: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationIcon: {
    fontSize: 20,
  },
  notificationDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F16B55",
  },
  searchBox: {
    height: 54,
    marginHorizontal: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EDF0F0",
  },
  searchIcon: {
    fontSize: 27,
    color: "#778581",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#172B2A",
    marginLeft: 10,
  },
  clearSearch: {
    fontSize: 16,
    color: "#89928F",
    paddingHorizontal: 6,
  },
  filterIcon: {
    fontSize: 23,
    color: "#087F75",
  },
  banner: {
    backgroundColor: "#087F75",
    marginHorizontal: 20,
    marginTop: 23,
    borderRadius: 20,
    padding: 20,
    minHeight: 185,
    overflow: "hidden",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bannerContent: {
    flex: 1,
    zIndex: 1,
  },
  bannerTag: {
    color: "#B8F1E6",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
    marginTop: 10,
  },
  bannerSubtitle: {
    color: "#D8F1ED",
    fontSize: 11,
    marginTop: 7,
  },
  bannerButton: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
    alignSelf: "flex-start",
    marginTop: 15,
  },
  bannerButtonText: {
    color: "#087F75",
    fontWeight: "800",
    fontSize: 12,
  },
  bannerIllustration: {
    fontSize: 76,
    alignSelf: "center",
    marginLeft: -10,
  },
  bannerSparkle: {
    position: "absolute",
    right: 18,
    top: 18,
    fontSize: 22,
  },
  stateBox: {
    alignItems: "center",
    paddingVertical: 45,
    gap: 12,
  },
  stateText: {
    color: "#89928F",
    fontSize: 13,
  },
  errorCard: {
    margin: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F6D5D2",
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172B2A",
  },
  errorMessage: {
    fontSize: 12,
    color: "#B42318",
    textAlign: "center",
    marginTop: 6,
  },
  retryButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 14,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  section: {
    marginTop: 28,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172B2A",
  },
  sectionSubtitle: {
    fontSize: 12,
    color: "#89928F",
    marginTop: 4,
  },
  seeAll: {
    fontSize: 12,
    color: "#087F75",
    fontWeight: "700",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryItem: {
    width: "22.5%",
    alignItems: "center",
    marginBottom: 14,
  },
  categoryIconBox: {
    width: 62,
    height: 62,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryEmoji: {
    fontSize: 27,
  },
  categoryName: {
    fontSize: 11,
    fontWeight: "600",
    color: "#45534F",
    marginTop: 8,
    textAlign: "center",
  },
  serviceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EEF0EF",
  },
  serviceImage: {
    width: 83,
    height: 88,
    borderRadius: 13,
    backgroundColor: "#EAF5F2",
    alignItems: "center",
    justifyContent: "center",
  },
  serviceEmoji: {
    fontSize: 37,
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 13,
  },
  serviceCategory: {
    color: "#087F75",
    fontSize: 10,
    fontWeight: "700",
  },
  serviceName: {
    color: "#172B2A",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 4,
  },
  serviceMeta: {
    color: "#89928F",
    fontSize: 11,
    marginTop: 7,
  },
  servicePrice: {
    color: "#172B2A",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#E5F5F2",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 5,
  },
  addButtonText: {
    color: "#087F75",
    fontSize: 23,
    fontWeight: "600",
    lineHeight: 26,
  },
  emptyText: {
    color: "#89928F",
    textAlign: "center",
    padding: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172B2A",
    marginBottom: 14,
  },
  cityOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: "#F7F9FA",
  },
  cityOptionActive: {
    backgroundColor: "#E5F5F2",
    borderWidth: 1,
    borderColor: "#087F75",
  },
  cityName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172B2A",
  },
  cityState: {
    fontSize: 11,
    color: "#7C858A",
    marginTop: 2,
  },
  cityCheck: {
    fontSize: 16,
    fontWeight: "800",
    color: "#087F75",
  },
});
