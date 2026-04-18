import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, StyleSheet } from 'react-native';
import { supabase } from '../supabaseClient';

const ProductList = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false });
      setProducts(data || []);
    };
    fetchProducts();
  }, []);

  return (
    <FlatList
      data={products}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Image source={item.image ? { uri: item.image } : require('../assets/images/logo.jpg')} style={styles.img} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.info}>{item.barcode} | {item.volume}</Text>
          </View>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 12, borderRadius: 20, marginBottom: 10, alignItems: 'center', elevation: 2 },
  img: { width: 50, height: 50, borderRadius: 10, marginRight: 15 },
  name: { fontWeight: 'bold', fontSize: 14, color: '#1e293b' },
  info: { fontSize: 12, color: '#64748b' }
});

export default ProductList;