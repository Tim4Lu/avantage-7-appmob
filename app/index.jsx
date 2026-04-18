import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Scan, Package, PlusCircle } from 'lucide-react-native';

import Scanner from '../components/Scanner';
import AddProduct from '../components/AddProduct';
import ProductList from '../components/ProductList';
import GlobalProductModal from '../components/GlobalProductModal';

export default function App() {
  const [view, setView] = useState('scan'); // Відразу відкриваємо Сканер
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [isGlobalModalOpen, setIsGlobalModalOpen] = useState(false);
  const [selectedBarcode, setSelectedBarcode] = useState('');

  return (
    <View style={styles.container}>
      {/* ФОН - zIndex: -1 гарантує, що він позаду всього */}
      <Image 
        source={require('../assets/images/bg.jpg')} 
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <SafeAreaView style={styles.safeArea}>
        
        {/* HEADER - Верхня плашка (70px) */}
        <View style={styles.header}>
          <Image 
            source={require('../assets/images/logo.jpg')} 
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* CONTENT - Займає все місце посередині */}
        <View style={styles.mainContent}>
          {view === 'scan' && (
            <View style={styles.full}>
              <Scanner onScanSuccess={(data) => { setScannedBarcode(data); setView('add'); }} />
            </View>
          )}
          
          {view === 'add' && (
            <View style={styles.full}>
              <AddProduct 
                initialBarcode={scannedBarcode} 
                onOpenGlobalModal={(b) => { setSelectedBarcode(b); setIsGlobalModalOpen(true); }} 
                onSave={() => setView('list')} 
              />
            </View>
          )}
          
          {view === 'list' && (
            <View style={styles.full}>
              <ProductList />
            </View>
          )}
        </View>

        {/* NAVIGATION - Нижня панель (80px) */}
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => setView('scan')} style={styles.navBtn}>
            <Scan size={28} color={view === 'scan' ? '#f97316' : '#94a3b8'} />
            <Text style={[styles.navLabel, { color: view === 'scan' ? '#f97316' : '#94a3b8' }]}>СКАНЕР</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setScannedBarcode(''); setView('add'); }} style={styles.navBtn}>
            <PlusCircle size={28} color={view === 'add' ? '#f97316' : '#94a3b8'} />
            <Text style={[styles.navLabel, { color: view === 'add' ? '#f97316' : '#94a3b8' }]}>ВРУЧНУ</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setView('list')} style={styles.navBtn}>
            <Package size={28} color={view === 'list' ? '#f97316' : '#94a3b8'} />
            <Text style={[styles.navLabel, { color: view === 'list' ? '#f97316' : '#94a3b8' }]}>СКЛАД</Text>
          </TouchableOpacity>
        </View>

      </SafeAreaView>

      <GlobalProductModal 
        isOpen={isGlobalModalOpen} 
        barcode={selectedBarcode} 
        onClose={() => setIsGlobalModalOpen(false)} 
        onUploadSuccess={() => { setIsGlobalModalOpen(false); setView('list'); }} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  backgroundImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', opacity: 0.5, zIndex: -1 },
  safeArea: { flex: 1 },
  header: { height: 70, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#ddd', elevation: 5 },
  logo: { width: '70%', height: 40 },
  mainContent: { flex: 1, padding: 15, zIndex: 10 },
  full: { flex: 1 },
  navbar: { height: 85, backgroundColor: '#0f172a', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 20 },
  navBtn: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  navLabel: { fontSize: 10, fontWeight: 'bold', marginTop: 4 }
});