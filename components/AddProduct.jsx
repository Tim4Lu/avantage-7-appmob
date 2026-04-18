import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, TouchableOpacity, TextInput, Alert, ActivityIndicator, PanResponder } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../supabaseClient';
import { 
  Save, CheckSquare, Square, ShieldCheck, 
  XCircle, PlusCircle, Image as ImageIcon, Camera, ChevronUp, ChevronDown 
} from 'lucide-react-native';

const AddProduct = ({ initialBarcode, onSave, onOpenGlobalModal }) => {
  const MIN_QTY = 1;
  const MAX_QTY = 100;
  const DRAG_STEP_PX = 15;

  const isObj = typeof initialBarcode === 'object' && initialBarcode !== null;
  const barcodeStr = isObj ? initialBarcode.barcode : (initialBarcode || '');
  const initialName = isObj ? initialBarcode.name : '';
  const initialImg = isObj ? initialBarcode.image : '';
  const initialVol = isObj ? initialBarcode.volume : '';
  const initialCB = isObj ? initialBarcode.hasCashback : false;

  const [quantity, setQuantityUnits] = useState(1);
  const barcode = String(barcodeStr || '').trim();
  const [isCashback, setIsCashback] = useState(initialCB);
  const [expiryDate, setExpiryDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [isCarlsberg, setIsCarlsberg] = useState(false);
  const [photo, setPhoto] = useState(null);
  
  const [foundProduct, setFoundProduct] = useState(initialName ? {
    name: initialName, image: initialImg, volume: initialVol, source: 'scanner'
  } : null);

  // --- ЛОГІКА ПОШУКУ ---
  useEffect(() => {
    if (barcode) findProductDetails(barcode);
  }, [barcode]);

  const findProductDetails = async (code) => {
    setSearching(true);
    try {
      const [localRes, cashbackRes] = await Promise.all([
        supabase.from('products').select('*').eq('barcode', code).not('expiry_date', 'is', null).order('expiry_date', { ascending: true }).limit(1),
        supabase.from('cashback_codes').select('*').eq('barcode', code)
      ]);
      
      setIsCashback(!!(cashbackRes.data?.length > 0));

      const localProduct = localRes?.data?.[0];
      if (localProduct) {
        setFoundProduct({ ...localProduct, source: 'local' });
        setIsCarlsberg(!!localProduct.is_carlsberg);
      } else if (!initialName) {
        await searchGlobalApi(code);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const searchGlobalApi = async (code) => {
    try {
      const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`);
      const apiData = await response.json();
      if (apiData.status === 1) {
        setFoundProduct({
          name: apiData.product.product_name || "Товар без назви",
          image: apiData.product.image_url,
          volume: apiData.product.quantity || "Не вказано",
          source: 'world'
        });
      }
    } catch (err) { setFoundProduct(null); }
  };

  // --- РОБОТА З КАМЕРОЮ ---
  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) setPhoto(result.assets[0].uri);
  };

  // --- КАСТОМНИЙ ДРАГ КІЛЬКОСТІ ---
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const deltaUnits = Math.round(-gestureState.dy / DRAG_STEP_PX);
        setQuantityUnits(prev => Math.max(MIN_QTY, Math.min(MAX_QTY, prev + deltaUnits)));
      },
    })
  ).current;

  // --- ЗБЕРЕЖЕННЯ ---
  const handleSave = async () => {
    if (!barcode || !foundProduct?.name) return Alert.alert("Помилка", "Товар не знайдено!");
    
    setLoading(true);
    const dateStr = expiryDate.toISOString().split('T')[0];

    try {
      const { data: existing } = await supabase.from('products').select('id, quantity').eq('barcode', barcode).eq('expiry_date', dateStr).single();

      const productPayload = {
        barcode,
        name: foundProduct.name,
        expiry_date: dateStr,
        quantity: existing ? existing.quantity + quantity : quantity,
        image: photo || foundProduct.image,
        volume: foundProduct.volume || "",
        is_carlsberg: isCarlsberg,
        is_cashback: isCashback
      };

      const { error } = existing 
        ? await supabase.from('products').update(productPayload).eq('id', existing.id)
        : await supabase.from('products').insert(productPayload);

      if (error) throw error;
      onSave();
    } catch (err) {
      Alert.alert("Помилка", err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="w-full max-w-md mx-auto">
      <View className="bg-white rounded-[2.5rem] p-6 shadow-xl space-y-5 border border-slate-50">
        
        {/* ФОТО БЛОК */}
        <View className="w-full h-48 bg-slate-50 rounded-[2rem] overflow-hidden border border-slate-100 items-center justify-center relative">
          {photo || foundProduct?.image ? (
            <Image 
              source={{ uri: photo || foundProduct.image }} 
              className="w-full h-full" 
              resizeMode="contain" 
            />
          ) : (
            <View className="items-center opacity-20">
              <ImageIcon size={48} color="#003399" />
              <Text className="text-[10px] font-black uppercase mt-2">Немає фото</Text>
            </View>
          )}
          
          <TouchableOpacity 
            onPress={takePhoto}
            className="absolute top-4 right-4 bg-white p-3 rounded-full shadow-md active:scale-90"
          >
            <Camera size={20} color="#003399" />
          </TouchableOpacity>

          <View className="absolute bottom-4 right-4 bg-white/90 px-3 py-1 rounded-lg border border-slate-100">
            <Text className="text-[10px] font-black text-av-blue">{barcode}</Text>
          </View>
        </View>

        {/* ІНФО */}
        <View className="items-center space-y-2">
          <Text className="text-center font-black text-av-blue text-base uppercase px-2">
            {searching ? "АНАЛІЗУЄМО..." : (foundProduct?.name || "ТОВАР НЕ РОЗПІЗНАНО")}
          </Text>

          <View className={`px-4 py-2 rounded-2xl flex-row items-center space-x-2 border ${
            isCashback ? 'bg-green-50 border-green-100' : 'bg-slate-50 border-slate-100 opacity-50'
          }`}>
            {isCashback ? <ShieldCheck size={16} color="#16a34a" /> : <XCircle size={16} color="#94a3b8" />}
            <Text className={`text-[10px] font-black uppercase ${isCashback ? 'text-green-600' : 'text-slate-400'}`}>
              {isCashback ? "Кешбек підтверджено" : "Без кешбеку"}
            </Text>
          </View>
        </View>

        {/* CARLSBERG TOGGLE */}
        <TouchableOpacity 
          onPress={() => setIsCarlsberg(!isCarlsberg)}
          className={`flex-row items-center justify-between p-4 rounded-2xl border-2 ${
            isCarlsberg ? 'border-av-orange bg-orange-50' : 'border-slate-50 bg-white'
          }`}
        >
          <View className="flex-row items-center space-x-3">
            {isCarlsberg ? <CheckSquare size={20} color="#f97316" /> : <Square size={20} color="#e2e8f0" />}
            <Text className={`font-black uppercase text-[10px] ${isCarlsberg ? 'text-av-orange' : 'text-slate-400'}`}>
              Carlsberg Group (55д)
            </Text>
          </View>
        </TouchableOpacity>

        {/* ВВІД ДАНИХ */}
        <View className="space-y-4">
          <TouchableOpacity 
            onPress={() => setShowDatePicker(true)}
            className="relative bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4"
          >
            <Text className="absolute -top-2 left-4 bg-white px-2 text-[8px] font-black text-slate-400 uppercase">Термін придатності</Text>
            <Text className="text-sm font-black text-av-blue">{expiryDate.toLocaleDateString('uk-UA')}</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={expiryDate}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setExpiryDate(selectedDate);
              }}
            />
          )}

          <View className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-[8px] font-black text-slate-400 uppercase">Кількість (тягни за центр)</Text>
              <Text className="text-sm font-black text-av-blue">{quantity} ШТ</Text>
            </View>

            {/* Твій свайп-контролер */}
            <View 
              {...panResponder.panHandlers}
              className="h-24 bg-white rounded-2xl border border-slate-100 items-center justify-center overflow-hidden"
            >
              <View className="absolute inset-x-0 h-[1px] bg-av-orange/20 top-1/2" />
              <Text className="text-slate-200 text-xs font-black mb-1">{quantity + 1}</Text>
              <Text className="text-av-blue text-3xl font-black">{quantity}</Text>
              <Text className="text-slate-200 text-xs font-black mt-1">{quantity - 1}</Text>
            </View>
          </View>
        </View>

        {/* КНОПКА */}
        <TouchableOpacity 
          onPress={handleSave}
          disabled={loading || !foundProduct}
          className={`w-full py-5 rounded-[2rem] flex-row items-center justify-center space-x-2 ${
            !foundProduct ? 'bg-slate-100' : 'bg-av-blue shadow-lg shadow-blue-200'
          }`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={18} color="white" />
              <Text className="text-white font-black uppercase text-xs tracking-widest">Записати у базу</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AddProduct;