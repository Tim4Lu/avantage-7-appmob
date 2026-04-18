import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { AlertCircle } from "lucide-react-native";
import { supabase } from "../supabaseClient";

const Scanner = ({ onScanSuccess }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const isProcessing = useRef(false);

  const handleBarcodeScanned = async ({ data }) => {
    if (isProcessing.current) return;
    isProcessing.current = true;

    try {
      const { data: product } = await supabase.from("products").select("*").eq("barcode", data).single();
      onScanSuccess(product || { barcode: data, isNew: true });
    } catch (err) {
      onScanSuccess({ barcode: data, isNew: true });
    } finally {
      setTimeout(() => { isProcessing.current = false; }, 2000);
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <AlertCircle size={48} color="#f97316" />
        <TouchableOpacity onPress={requestPermission} style={styles.btn}><Text style={styles.btnText}>ДАЙ ДОЗВІЛ</Text></TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={StyleSheet.absoluteFill} onBarcodeScanned={handleBarcodeScanned} />
      <View style={styles.laser} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', aspectRatio: 1, borderRadius: 30, overflow: 'hidden', borderWeight: 4, borderColor: '#1e3a8a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  btn: { backgroundColor: '#f97316', padding: 15, borderRadius: 15, marginTop: 20 },
  btnText: { color: 'white', fontWeight: 'bold' },
  laser: { position: 'absolute', top: '50%', width: '100%', height: 2, backgroundColor: 'red', opacity: 0.5 }
});

export default Scanner;