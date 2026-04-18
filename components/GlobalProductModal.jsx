import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const GlobalProductModal = ({ isOpen, onClose, barcode }) => {
  return (
    <Modal visible={isOpen} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.title}>Пошук для: {barcode}</Text>
          <Text>Тут буде результат з OpenFoodFacts...</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={{ color: 'white' }}>ЗАКРИТИ</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  content: { backgroundColor: 'white', padding: 30, borderRadius: 30 },
  title: { fontWeight: 'bold', fontSize: 18, marginBottom: 10 },
  closeBtn: { backgroundColor: '#ef4444', padding: 15, borderRadius: 15, marginTop: 20, alignItems: 'center' }
});

export default GlobalProductModal;