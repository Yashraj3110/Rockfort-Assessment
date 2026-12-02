import axios from "axios";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  normalizeApiUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from "@/services/api";

type ServerUrlModalProps = {
  visible: boolean;
  onClose: () => void;
  onSaved?: (newUrl: string) => void;
};

/**
 * Allows updating the Laravel API URL inside the installed app when the PC's IP changes.
 */
export default function ServerUrlModal({
  visible,
  onClose,
  onSaved,
}: ServerUrlModalProps) {
  const [urlInput, setUrlInput] = useState(DEFAULT_API_BASE_URL);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    getApiBaseUrl().then((current) => {
      if (!active) return;
      setUrlInput(current);
      setStatusMsg("");
      setIsError(false);
    });
    return () => {
      active = false;
    };
  }, [visible]);

  const handleTest = async () => {
    try {
      setTesting(true);
      setIsError(false);
      setStatusMsg("");
      const normalized = normalizeApiUrl(urlInput);
      setUrlInput(normalized);

      await axios.get(`${normalized}/services?per_page=1`, {
        headers: { Accept: "application/json" },
        timeout: 6000,
      });

      setStatusMsg(`Connected to ${normalized}`);
    } catch (err: any) {
      setIsError(true);
      if (err?.response) {
        setStatusMsg(`Server responded (${err.response.status}).`);
        setIsError(false);
      } else {
        setStatusMsg(
          err?.message && !err?.isAxiosError
            ? err.message
            : "Cannot reach server. Check same Wi-Fi/hotspot, firewall port 8000, and --host=0.0.0.0.",
        );
      }
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setIsError(false);
      setStatusMsg("");
      const saved = await setApiBaseUrl(urlInput);
      onSaved?.(saved);
      onClose();
    } catch (err: any) {
      setIsError(true);
      setStatusMsg(err?.message || "Invalid server URL.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const def = await resetApiBaseUrl();
      setUrlInput(def);
      setIsError(false);
      setStatusMsg(`Reset to default: ${def}`);
      onSaved?.(def);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.overlay}
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Laravel Server URL</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.hint}>
            Enter your PC&apos;s IP (e.g. 192.168.29.213) or full URL. Both devices
            must be on the same Wi-Fi or hotspot with Laravel running via{" "}
            <Text style={styles.code}>
              php artisan serve --host=0.0.0.0 --port=8000
            </Text>
            .
          </Text>

          <Text style={styles.label}>API Base URL</Text>
          <TextInput
            style={styles.input}
            placeholder="http://192.168.29.213:8000/api/homeease"
            placeholderTextColor="#929B98"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            value={urlInput}
            onChangeText={setUrlInput}
          />

          {!!statusMsg && (
            <Text style={[styles.status, isError && styles.statusError]}>
              {statusMsg}
            </Text>
          )}

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.secondaryBtn, testing && styles.disabled]}
              onPress={handleTest}
              disabled={testing || saving}
            >
              {testing ? (
                <ActivityIndicator color="#087F75" size="small" />
              ) : (
                <Text style={styles.secondaryBtnText}>Test</Text>
              )}
            </Pressable>

            <Pressable
              style={[styles.primaryBtn, saving && styles.disabled]}
              onPress={handleSave}
              disabled={testing || saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Save URL</Text>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={handleReset}
            disabled={testing || saving}
            style={styles.resetBtn}
          >
            <Text style={styles.resetText}>
              Reset to build default ({DEFAULT_API_BASE_URL})
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  title: { fontSize: 18, fontWeight: "800", color: "#172B2A" },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F2F5F4",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { fontSize: 15, fontWeight: "700", color: "#45534F" },
  hint: {
    fontSize: 12,
    color: "#606E6A",
    lineHeight: 18,
    marginBottom: 12,
  },
  code: {
    fontWeight: "700",
    color: "#172B2A",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#344440",
    marginBottom: 7,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#DDE5E2",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#172B2A",
    backgroundColor: "#FAFAFA",
  },
  status: {
    fontSize: 12,
    color: "#087F75",
    marginTop: 10,
    fontWeight: "600",
  },
  statusError: {
    color: "#B42318",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#087F75",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { color: "#087F75", fontSize: 14, fontWeight: "700" },
  primaryBtn: {
    flex: 2,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#087F75",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  resetBtn: {
    marginTop: 14,
    alignItems: "center",
  },
  resetText: {
    fontSize: 12,
    color: "#6E7B77",
    textDecorationLine: "underline",
  },
});
