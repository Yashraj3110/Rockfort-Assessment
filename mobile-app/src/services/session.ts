import AsyncStorage from "@react-native-async-storage/async-storage";

type AuthListener = (token: string | null) => void;

const listeners = new Set<AuthListener>();

function notifyAuthListeners(token: string | null) {
  listeners.forEach((listener) => listener(token));
}

export function subscribeAuth(listener: AuthListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getStoredToken(): Promise<string | null> {
  return AsyncStorage.getItem("homeease_token");
}

export async function saveAuthSession(token: string, customer: any) {
  await AsyncStorage.setItem("homeease_token", token);
  await AsyncStorage.setItem("homeease_customer", JSON.stringify(customer ?? {}));
  notifyAuthListeners(token);
}

export async function clearAuthSession() {
  await AsyncStorage.multiRemove(["homeease_token", "homeease_customer"]);
  notifyAuthListeners(null);
}
