import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "@/services/api";

export default function LoginScreen() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Convert a 10-digit Indian number into E.164 format.
  const getFormattedPhone = () => {
    const number = phone.replace(/\D/g, "");
    return number.length === 10 ? `+91${number}` : phone.trim();
  };

  // Request OTP from Laravel.
  const sendOtp = async () => {
    const formattedPhone = getFormattedPhone();

    if (!/^\+[1-9]\d{7,14}$/.test(formattedPhone)) {
      setMessage("Enter a valid phone number with country code.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/send-otp", {
        phone: formattedPhone,
      });

      setPhone(formattedPhone);
      setOtpSent(true);
      setMessage(response.data.message || "OTP sent successfully.");
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          "Unable to send OTP. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and save the Sanctum token.
  const verifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setMessage("Enter the 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/verify-otp", {
        phone: getFormattedPhone(),
        otp,
      });

      await AsyncStorage.setItem("homeease_token", response.data.token);
      await AsyncStorage.setItem(
        "homeease_customer",
        JSON.stringify(response.data.customer),
      );

      router.replace("/(tabs)");
    } catch (error: any) {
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
            placeholder="6-digit OTP"
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
          />
        </>
      )}

      {!!message && <Text style={styles.message}>{message}</Text>}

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
            setMessage("");
          }}
        >
          <Text style={styles.changeNumber}>Change phone number</Text>
        </TouchableOpacity>
      )}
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
  changeNumber: {
    textAlign: "center",
    color: "#087F75",
    marginTop: 20,
    fontWeight: "600",
  },
});
