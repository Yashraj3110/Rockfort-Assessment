import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ServiceCategory,
  ServiceItem,
  extractApiError,
  fetchCategories,
  fetchServices,
  formatCurrency,
  formatDuration,
  getCategoryEmoji,
} from "@/services/homeease";

export default function ServicesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    categoryId?: string;
    category?: string;
    search?: string;
  }>();

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    params.categoryId ? Number(params.categoryId) : null,
  );
  const [search, setSearch] = useState(params.search || "");
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Load categories from the backend.
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const list = await fetchCategories();
        if (!active) return;
        setCategories(list);

        if (!params.categoryId && params.category) {
          const matched = list.find(
            (cat) => cat.name.toLowerCase() === params.category?.toLowerCase(),
          );
          if (matched) {
            setSelectedCategoryId(matched.id);
          }
        }
      } catch (err: any) {
        console.error("Categories API error:", err.response?.data || err.message);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, [params.category, params.categoryId]);

  // Sync URL params when navigating again with new category or search.
  useEffect(() => {
    if (params.categoryId) {
      setSelectedCategoryId(Number(params.categoryId));
    } else if (params.category && categories.length > 0) {
      const matched = categories.find(
        (cat) => cat.name.toLowerCase() === params.category?.toLowerCase(),
      );
      setSelectedCategoryId(matched ? matched.id : null);
    } else if (!params.category && !params.categoryId) {
      setSelectedCategoryId(null);
    }

    if (typeof params.search === "string") {
      setSearch(params.search);
    }
  }, [params.categoryId, params.category, params.search, categories]);

  const loadServices = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError("");

        const list = await fetchServices({
          category_id: selectedCategoryId ?? undefined,
          per_page: 100,
        });
        setServices(list);
      } catch (err: any) {
        setError(
          extractApiError(err, "Unable to load services. Please try again."),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategoryId],
  );

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return services;

    return services.filter(
      (service) =>
        service.name.toLowerCase().includes(query) ||
        (service.description || "").toLowerCase().includes(query) ||
        (service.category?.name || "").toLowerCase().includes(query),
    );
  }, [services, search]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(tabs)")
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

      {/* Search */}
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          placeholder="Search services..."
          placeholderTextColor="#929B98"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        )}
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      >
        <Pressable
          onPress={() => setSelectedCategoryId(null)}
          style={[
            styles.categoryButton,
            selectedCategoryId === null && styles.activeCategory,
          ]}
        >
          <Text
            style={[
              styles.categoryText,
              selectedCategoryId === null && styles.activeCategoryText,
            ]}
          >
            All
          </Text>
        </Pressable>

        {categories.map((category) => {
          const active = selectedCategoryId === category.id;
          return (
            <Pressable
              key={category.id}
              onPress={() => setSelectedCategoryId(category.id)}
              style={[styles.categoryButton, active && styles.activeCategory]}
            >
              <Text
                style={[
                  styles.categoryText,
                  active && styles.activeCategoryText,
                ]}
              >
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Services List */}
      <ScrollView
        style={styles.serviceScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.serviceList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadServices(true)}
            tintColor="#087F75"
          />
        }
      >
        {loading ? (
          <View style={styles.empty}>
            <ActivityIndicator size="large" color="#087F75" />
            <Text style={styles.emptyText}>Loading services...</Text>
          </View>
        ) : error ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Unable to load services</Text>
            <Text style={styles.emptyText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => loadServices()}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={styles.resultText}>
              {filteredServices.length}{" "}
              {filteredServices.length === 1 ? "service" : "services"} available
            </Text>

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
                    {!!service.description && (
                      <Text style={styles.serviceDesc} numberOfLines={1}>
                        {service.description}
                      </Text>
                    )}
                    <Text style={styles.serviceMeta}>
                      ⏱ {formatDuration(service.duration_minutes)}
                    </Text>
                    <Text style={styles.servicePrice}>
                      {formatCurrency(service.price)}
                    </Text>
                  </View>

                  <Text style={styles.arrow}>›</Text>
                </Pressable>
              );
            })}

            {filteredServices.length === 0 && (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyTitle}>No services found</Text>
                <Text style={styles.emptyText}>
                  Try another search or category.
                </Text>
                {(selectedCategoryId !== null || search.length > 0) && (
                  <Pressable
                    style={styles.retryButton}
                    onPress={() => {
                      setSelectedCategoryId(null);
                      setSearch("");
                    }}
                  >
                    <Text style={styles.retryText}>Reset Filters</Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F9FA",
  },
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
  backText: {
    fontSize: 30,
    color: "#172B2A",
    marginTop: -4,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#172B2A",
  },
  subtitle: {
    fontSize: 12,
    color: "#89928F",
    marginTop: 4,
  },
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
  searchIcon: {
    fontSize: 25,
    color: "#89928F",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: "#172B2A",
  },
  clearText: {
    fontSize: 15,
    color: "#89928F",
    paddingHorizontal: 6,
  },
  categoryScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 20,
  },
  categoryContent: {
    paddingHorizontal: 20,
    paddingVertical: 2,
    alignItems: "center",
    gap: 9,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    minHeight: 38,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    flexShrink: 0,
  },
  activeCategory: {
    backgroundColor: "#087F75",
  },
  categoryText: {
    color: "#66716D",
    fontSize: 12,
    fontWeight: "600",
  },
  activeCategoryText: {
    color: "#FFFFFF",
  },
  serviceScroll: {
    flex: 1,
  },
  serviceList: {
    padding: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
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
  serviceEmoji: {
    fontSize: 35,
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
  serviceDesc: {
    color: "#7C858A",
    fontSize: 11,
    marginTop: 3,
  },
  serviceMeta: {
    color: "#89928F",
    fontSize: 11,
    marginTop: 5,
  },
  servicePrice: {
    color: "#172B2A",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 5,
  },
  arrow: {
    fontSize: 25,
    color: "#89928F",
    marginHorizontal: 5,
  },
  empty: {
    alignItems: "center",
    paddingTop: 65,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172B2A",
    marginTop: 14,
  },
  emptyText: {
    fontSize: 12,
    color: "#89928F",
    marginTop: 7,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#087F75",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 18,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
