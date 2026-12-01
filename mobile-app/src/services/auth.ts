import { router } from "expo-router";
import api from "@/services/api";
import { clearAuthSession } from "@/services/session";

export const logout = async () => {
  try {
    await api.post("/logout").catch(() => {});
    await clearAuthSession();
    router.replace("/login");
  } catch (error) {
    console.error("Logout failed:", error);
  }
};
