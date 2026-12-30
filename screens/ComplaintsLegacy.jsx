import { translateMessage, t, useTranslation } from '../localization';
import React, { useState, useRef, useLayoutEffect } from "react";
import { View, TouchableOpacity, Alert, ScrollView } from 'react-native';
import TextInput from '../localization/LocalizedTextInput';
import Text from '../localization/LocalizedText';
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Entypo from "@expo/vector-icons/Entypo";

import { COLORS, SIZES } from "../constants";

import SubmitButton from "../components/common/SubmitButton";
import AttachmentPicker from "../components/attachment/AttachmentPicker";
import AttachmentBottomSheet from "../components/attachment/AttachmentBottomSheet";

import { useAttachmentPicker } from "../hooks/useAttachmentPicker";
import { assertCapability, getCapabilitySnapshot } from "../services/capabilityPolicy";
import { describeHttpFailure } from "../utils/httpDiagnostics";
import { getAuthSessionGeneration } from "../utils/authSessionGuard";

import {
  createComplaint,
  uploadComplaintAttachment,
} from "../services/api/complaint.service";

/**
 * TEMPORARY (New Home Experience experiment) — the classic Complaints screen,
 * preserved exactly as it shipped.
 *
 * Everything below is the original `screens/Complaints.jsx` verbatim: the same
 * header, the same shadowed <TextInput>, the same <AttachmentPicker> and
 * <AttachmentBottomSheet>, the same inline `submitComplaint`. Unlike the other
 * legacy screens it keeps its own state and submit flow inline rather than
 * reading them from a shared hook, so this file is untouched by the redesign —
 * hooks/useComplaint.js is a faithful lift of the flow below, used by the modern
 * screen only.
 *
 * On removal of the experiment: delete this file and point the "Complaints"
 * route at `screens/Complaints.jsx` unconditionally.
 */
const ComplaintsLegacy = () => {
  const { language, isRTL } = useTranslation();
  const actionGeneration = useRef(getAuthSessionGeneration()).current;
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isBottomSheetVisible, setBottomSheetVisible] = useState(false);

  const navigation = useNavigation();

  const { pickFromCamera, pickFromGallery, pickDocument } =
    useAttachmentPicker("complaints");

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: true,
      headerShadowVisible: false,
      headerTitle: t("Complaints"),
      headerTitleAlign: "center",
      headerLeft: () => (
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Entypo
            name={isRTL ? "chevron-right" : "chevron-left"}
            size={SIZES.xxxLarge - 5}
            color={COLORS.primary}
          />
        </TouchableOpacity>
      ),
    });
  }, [navigation, language, isRTL]);

  /**
   * Open Bottom Sheet
   */
  const pickFile = () => {
    setBottomSheetVisible(true);
  };

  const handlePickCamera = () => {
    setBottomSheetVisible(false);

    setTimeout(async () => {
      const pickedFile = await pickFromCamera();
      if (pickedFile) setFile(pickedFile);
    }, 400);
  };

  const handlePickGallery = () => {
    setBottomSheetVisible(false);

    setTimeout(async () => {
      const pickedFile = await pickFromGallery();
      if (pickedFile) setFile(pickedFile);
    }, 400);
  };

  const handlePickDocument = () => {
    setBottomSheetVisible(false);

    setTimeout(async () => {
      const pickedFile = await pickDocument();
      if (pickedFile) setFile(pickedFile);
    }, 400);
  };

  const submitComplaint = async () => {
    if (!message.trim()) {
      Alert.alert(t("Validation"), t("Please enter complaint message"));
      return;
    }

    setLoading(true);

    try {
      const date = new Date().toISOString().replace("T", " ").slice(0, 19);

      const capabilityScope = await assertCapability("complaints", { generation: actionGeneration });
      const result = await createComplaint({ date, message }, { capabilityScope });

      if (result.error) {
        throw new Error(result.error);
      }

      const docname = result?.message?.message?.name;

      if (!docname) {
        throw new Error("Complaint created but docname missing");
      }

      let fileLost = false;
      if (file) {
        try {
          await uploadComplaintAttachment(file, docname, { capabilityScope });
        } catch (error) {
          // An account or permission change still ends as a failure below.
          await assertCapability("complaints", capabilityScope);
          // The complaint is already saved. Calling it failed gets it sent twice.
          console.log("Complaint attachment failed:", describeHttpFailure(error));
          fileLost = true;
        }
      }

      await getCapabilitySnapshot(capabilityScope);
      Alert.alert(
        fileLost ? t("Warning") : t("Success"),
        fileLost ? t("Complaint submitted, but the file could not be attached.") : t("Complaint submitted successfully"),
      );

      setMessage("");
      setFile(null);
    } catch (error) {
      Alert.alert(t("Error"), translateMessage(error?.message || t("Failed to submit complaint")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView className="p-4" contentContainerStyle={{ paddingBottom: 40 }}>
        <Text className="text-xl font-semibold mb-4 text-gray-800">{t("Complaint Details")}</Text>

        {/* MESSAGE BOX */}
        <TextInput
          style={{
            minHeight: 160,
            maxHeight: 240,
            backgroundColor: "#fff",
            borderRadius: 10,
            padding: 16,
            marginBottom: 14,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.12,
            shadowRadius: 6,
            elevation: 3,
          }}
          placeholder={t("Enter your message here...")}
          multiline
          value={message}
          onChangeText={setMessage}
          textAlignVertical="top"
        />

        {/* ATTACH FILE */}
        <AttachmentPicker
          file={file}
          onPick={pickFile}
          onRemove={() => setFile(null)}
          label={t("Attach file (optional)")}
        />

        {/* FOOTER */}
        <View
          style={{
            padding: 16,
            paddingBottom: 24,
            borderTopWidth: 1,
            borderTopColor: "#f1f5f9",
            backgroundColor: "#fff",
          }}
        ></View>
        <SubmitButton
          title={t("Submit Complaint")}
          loading={loading}
          onPress={submitComplaint}
        />
      </ScrollView>

      {/* Attachment Bottom Sheet */}
      <AttachmentBottomSheet
        visible={isBottomSheetVisible}
        onClose={() => setBottomSheetVisible(false)}
        onSelectCamera={handlePickCamera}
        onSelectGallery={handlePickGallery}
        onSelectDocument={handlePickDocument}
      />
    </SafeAreaView>
  );
};

export default ComplaintsLegacy;
