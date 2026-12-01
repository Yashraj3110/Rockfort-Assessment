import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
const categories = [
  { id: 1, name: "Cleaning", icon: "🧹", color: "#E5F5F2" },
  { id: 2, name: "Plumbing", icon: "🔧", color: "#EAF0FF" },
  { id: 3, name: "Electrical", icon: "💡", color: "#FFF5DF" },
  { id: 4, name: "Painting", icon: "🎨", color: "#FCEBEE" },
  { id: 5, name: "Appliance", icon: "🧊", color: "#E9F5FC" },
  { id: 6, name: "Pest Control", icon: "🐜", color: "#F1EDFC" },
  { id: 7, name: "Carpentry", icon: "🪚", color: "#F9EFE5" },
  { id: 8, name: "More", icon: "➕", color: "#EEEEF0" },
];

const services = [
  {
    id: 1,
    name: "Full Home Cleaning",
    category: "Cleaning",
    price: "₹1,499",
    duration: "3-4 hours",
    rating: "4.8",
    icon: "🧹",
  },
  {
    id: 2,
    name: "Bathroom Cleaning",
    category: "Cleaning",
    price: "₹499",
    duration: "1 hour",
    rating: "4.9",
    icon: "🚿",
  },
  {
    id: 3,
    name: "AC Service",
    category: "Appliance",
    price: "₹599",
    duration: "1-2 hours",
    rating: "4.7",
    icon: "❄️",
  },
];

export default function HomeScreen() {
  const [search, setSearch] = useState("");
const router = useRouter();
  const filteredServices = services.filter((service) =>
    service.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good afternoon 👋</Text>
            <Text style={styles.userName}>What do you need today?</Text>

            <Pressable style={styles.location}>
              <Text style={styles.locationIcon}>📍</Text>
              <Text style={styles.locationText}>Kota, Rajasthan</Text>
              <Text style={styles.chevron}>⌄</Text>
            </Pressable>
          </View>

          <Pressable style={styles.notification}>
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
            style={styles.searchInput}
          />
          <Text style={styles.filterIcon}>☷</Text>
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

        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Explore Categories</Text>
            <Pressable onPress={() => router.push("/services")}>
              <Text style={styles.seeAll}>See all →</Text>
            </Pressable>
          </View>

          <View style={styles.categoryGrid}>
            {categories.map((category) => (
              <Pressable
                key={category.id}
                style={styles.categoryItem}
                onPress={() =>
                  category.name === "More"
                    ? router.push("/services")
                    : router.push({
                        pathname: "/services",
                        params: { category: category.name },
                      })
                }
              >
                <View
                  style={[
                    styles.categoryIconBox,
                    { backgroundColor: category.color },
                  ]}
                >
                  <Text style={styles.categoryEmoji}>{category.icon}</Text>
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
              </Pressable>
            ))}
          </View>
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

                <Text style={styles.servicePrice}>{service.price}</Text>
              </View>

              <Pressable
                style={styles.addButton}
                onPress={() => router.push(`/service/${service.id}`)}
              >
                <Text style={styles.addButtonText}>+</Text>
              </Pressable>
            </Pressable>
          ))}

          {filteredServices.length === 0 && (
            <Text style={styles.emptyText}>No matching services found.</Text>
          )}
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 25 }} />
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
    justifyContent: "space-between",
  },
  categoryItem: {
    width: "23%",
    alignItems: "center",
    marginBottom: 18,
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
});
