
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export const logout = async () => {
  try {
    await AsyncStorage.multiRemove([
      "homeease_token",
      "homeease_customer",
    ]);

    router.replace("/login");
  } catch (error) {
    console.error("Logout failed:", error);
  }
};
