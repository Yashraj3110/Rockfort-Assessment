import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import ServerUrlModal from "@/components/ServerUrlModal";
import api, { DEFAULT_API_BASE_URL, getApiBaseUrl } from "@/services/api";
import { saveAuthSession } from "@/services/session";

export default function LoginScreen() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [serverUrl, setServerUrl] = useState(DEFAULT_API_BASE_URL);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  useEffect(() => {
    getApiBaseUrl().then((url) => setServerUrl(url));
  }, []);

  // Convert phone input into clean E.164 format (10-digit Indian numbers default to +91).
  const getFormattedPhone = () => {
    const trimmed = phone.trim().replace(/[\s()-]/g, "");
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length === 10) return `+91${digits}`;
    if (trimmed.startsWith("+")) return `+${digits}`;
    return digits ? `+${digits}` : "";
  };

  // Request OTP from Laravel (development uses fixed OTP 123456).
  const sendOtp = async () => {
    const formattedPhone = getFormattedPhone();

    if (!/^\+[1-9]\d{7,14}$/.test(formattedPhone)) {
      setIsError(true);
      setMessage("Enter a valid phone number with country code.");
      return;
    }

    try {
      setLoading(true);
      setIsError(false);
      setMessage("");

      const response = await api.post("/send-otp", {
        phone: formattedPhone,
      });

      setPhone(formattedPhone);
      setOtpSent(true);

      const devOtp = response.data?.development_otp;
      setMessage(
        devOtp
          ? `${response.data?.message || "OTP sent."} (OTP: ${devOtp})`
          : response.data?.message || "OTP sent successfully.",
      );
    } catch (error: any) {
      setIsError(true);
      setMessage(
        error.response?.data?.message ||
          (!error.response
            ? `Cannot reach server (${serverUrl}). Check Wi-Fi/hotspot and tap Server URL below.`
            : "Unable to send OTP. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and save the Sanctum token.
  const verifyOtp = async () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      setIsError(true);
      setMessage("Enter the 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      setIsError(false);
      setMessage("");

      const response = await api.post("/verify-otp", {
        phone: getFormattedPhone(),
        otp: otp.trim(),
      });

      const token = response.data?.token;
      if (!token) {
        setIsError(true);
        setMessage("Login failed: authentication token was not returned.");
        return;
      }

      await saveAuthSession(token, response.data?.customer);
      router.replace("/(tabs)");
    } catch (error: any) {
      setIsError(true);
      setMessage(error.response?.data?.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>HomeEase</Text>
      <Text style={styles.heading}>Welcome Home</Text>
      <Text style={styles.subtitle}>
        Book trusted home services at your convenience.
      </Text>

      <Text style={styles.label}>Mobile Number</Text>
      <TextInput
        style={styles.input}
        placeholder="+919876543210"
        placeholderTextColor="#929B98"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        editable={!otpSent && !loading}
      />

      {otpSent && (
        <>
          <Text style={styles.label}>Enter OTP</Text>
          <TextInput
            style={styles.input}
            placeholder="6-digit OTP (e.g. 123456)"
            placeholderTextColor="#929B98"
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
          />
        </>
      )}

      {!!message && (
        <Text style={[styles.message, isError && styles.errorMessage]}>
          {message}
        </Text>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={otpSent ? verifyOtp : sendOtp}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {otpSent ? "Verify & Continue" : "Send OTP"}
          </Text>
        )}
      </TouchableOpacity>

      {otpSent && (
        <TouchableOpacity
          onPress={() => {
            setOtpSent(false);
            setOtp("");
            setIsError(false);
            setMessage("");
          }}
        >
          <Text style={styles.changeNumber}>Change phone number</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.serverButton}
        onPress={() => setServerModalVisible(true)}
      >
        <Text style={styles.serverLabel} numberOfLines={1}>
          Server: {serverUrl}
        </Text>
        <Text style={styles.serverAction}>Change Server URL</Text>
      </TouchableOpacity>

      <ServerUrlModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
        onSaved={(newUrl) => {
          setServerUrl(newUrl);
          setIsError(false);
          setMessage("");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 28,
    backgroundColor: "#FFFFFF",
  },
  logo: {
    fontSize: 28,
    fontWeight: "800",
    color: "#087F75",
    marginBottom: 30,
  },
  heading: {
    fontSize: 27,
    fontWeight: "700",
    color: "#172B28",
  },
  subtitle: {
    fontSize: 14,
    color: "#7B8582",
    marginTop: 8,
    marginBottom: 35,
    lineHeight: 21,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#263A36",
    marginBottom: 9,
    marginTop: 16,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: "#DDE5E2",
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    color: "#172B28",
  },
  button: {
    height: 52,
    backgroundColor: "#087F75",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 25,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  message: {
    color: "#087F75",
    marginTop: 14,
    fontSize: 13,
  },
  errorMessage: {
    color: "#B42318",
  },
  changeNumber: {
    textAlign: "center",
    color: "#087F75",
    marginTop: 20,
    fontWeight: "600",
  },
  serverButton: {
    marginTop: 28,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#F4F7F6",
    alignItems: "center",
  },
  serverLabel: {
    fontSize: 11,
    color: "#6E7B77",
  },
  serverAction: {
    fontSize: 12,
    color: "#087F75",
    fontWeight: "700",
    marginTop: 3,
  },
});
