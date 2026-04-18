import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import {
    CheckSquare,
    Image as ImageIcon,
    Square,
    X,
} from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    PanResponder,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../supabaseClient.js";

const isExpiredBatch = (batch) => new Date(batch.expiry_date) <= new Date();

const EditProductModal = ({ isOpen, onClose, product, onRefresh }) => {
  const [editingProduct, setEditingProduct] = useState(null);
  const [newPhotoUri, setNewPhotoUri] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [writeOffExpiredQty, setWriteOffExpiredQty] = useState(0);
  const [isDraggingWriteOff, setIsDraggingWriteOff] = useState(false);
  // Зберігаємо початкове значення для плавного свайпу
  const writeOffStartValue = useRef(0);

  const [isDraggingQty, setIsDraggingQty] = useState(false);
  const qtyStartValue = useRef(0);

  // Стейт для нативного календаря
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (isOpen && product) {
      setEditingProduct({
        ...product,
        name: product.name || "",
        image: product.image || "",
        volume: product.volume || "",
        is_cashback: !!product.is_cashback,
        is_carlsberg: !!product.is_carlsberg,
        batches: product.batches.map((b) => ({
          ...b,
          quantity: Number(b.quantity) || 1,
          expiry_date: b.expiry_date || "",
        })),
      });
      setWriteOffExpiredQty(0);
      setNewPhotoUri(null);
    }
  }, [isOpen, product]);

  // НАЛАШТУВАННЯ СВАЙПІВ (PanResponder замість onPointerMove)
  const qtyPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsDraggingQty(true);
        // Фіксуємо значення на момент початку торкання
        qtyStartValue.current =
          Number(editingProduct?.batches[0]?.quantity) || 0;
      },
      onPanResponderMove: (evt, gestureState) => {
        // gestureState.dy показує, наскільки пікселів палець зсунувся по вертикалі
        const deltaUnits = Math.round(-gestureState.dy / 15); // Чутливість (менше число - швидше міняється)
        const nextQty = Math.max(0, qtyStartValue.current + deltaUnits);

        setEditingProduct((prev) => {
          if (!prev || !prev.batches[0]) return prev;
          const newBatches = [...prev.batches];
          newBatches[0] = { ...newBatches[0], quantity: nextQty };
          return { ...prev, batches: newBatches };
        });
      },
      onPanResponderRelease: () => setIsDraggingQty(false),
      onPanResponderTerminate: () => setIsDraggingQty(false),
    }),
  ).current;

  const writeOffPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsDraggingWriteOff(true);
        writeOffStartValue.current = writeOffExpiredQty;
      },
      onPanResponderMove: (evt, gestureState) => {
        if (!editingProduct) return;
        const totalExpired = editingProduct.batches
          .filter((b) => b.expiry_date && isExpiredBatch(b))
          .reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);

        const deltaUnits = Math.round(-gestureState.dy / 15);
        const nextValue = Math.max(
          0,
          Math.min(totalExpired, writeOffStartValue.current + deltaUnits),
        );
        setWriteOffExpiredQty(nextValue);
      },
      onPanResponderRelease: () => setIsDraggingWriteOff(false),
      onPanResponderTerminate: () => setIsDraggingWriteOff(false),
    }),
  ).current;

  if (!isOpen || !editingProduct) return null;

  const totalExpiredQuantity = editingProduct.batches
    .filter((batch) => batch.expiry_date && isExpiredBatch(batch))
    .reduce((sum, batch) => sum + (Number(batch.quantity) || 0), 0);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, // TODO: Оновити MediaType, якщо Expo 50+
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets) {
      setNewPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      return Alert.alert("Увага", "Потрібен дозвіл на камеру");

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets) {
      setNewPhotoUri(result.assets[0].uri);
    }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      const cleanName = editingProduct.name.trim();
      if (!cleanName) throw new Error("Назва товару обов'язкова");

      let finalImageUrl = editingProduct.image;

      // Якщо є нове фото, вантажимо в Supabase (Спрощена логіка з GlobalModal)
      if (newPhotoUri) {
        const fileName = `edit_${Date.now()}.jpg`;
        const photoFormData = new FormData();
        photoFormData.append("file", {
          uri: newPhotoUri,
          name: fileName,
          type: "image/jpeg",
        });

        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(fileName, photoFormData);
        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("products").getPublicUrl(fileName);
        finalImageUrl = publicUrl;
      }

      for (const batch of editingProduct.batches) {
        const { error } = await supabase
          .from("products")
          .update({
            name: cleanName,
            image: finalImageUrl || null,
            volume: editingProduct.volume || "",
            is_cashback: !!editingProduct.is_cashback,
            is_carlsberg: !!editingProduct.is_carlsberg,
            quantity: Math.max(0, Number(batch.quantity)),
            expiry_date: batch.expiry_date,
          })
          .eq("id", batch.id);
        if (error) throw error;
      }

      let toWriteOff = writeOffExpiredQty;
      if (toWriteOff > 0) {
        const expiredBatches = editingProduct.batches
          .filter((b) => b.expiry_date && isExpiredBatch(b))
          .sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));

        for (const batch of expiredBatches) {
          if (toWriteOff <= 0) break;
          const currentQty = Number(batch.quantity) || 0;
          const deduct = Math.min(currentQty, toWriteOff);
          const nextQty = currentQty - deduct;
          toWriteOff -= deduct;
          await supabase
            .from("products")
            .update(
              nextQty > 0
                ? { quantity: nextQty }
                : { quantity: 0, expiry_date: null },
            )
            .eq("id", batch.id);
        }
      }
      onRefresh();
      onClose();
    } catch (err) {
      Alert.alert("Помилка", err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-slate-900/60 sm:p-4">
        <View className="w-full bg-white rounded-t-[2.5rem] shadow-2xl flex-col max-h-[90%] overflow-hidden">
          {/* ШАПКА */}
          <View className="p-6 border-b border-slate-100 flex-row justify-between items-center bg-white">
            <Text className="text-blue-900 font-black uppercase text-[11px] tracking-widest">
              Редагування товару
            </Text>
            <TouchableOpacity onPress={onClose} className="p-2 -mr-2">
              <X size={22} color="#cbd5e1" />
            </TouchableOpacity>
          </View>

          {/* КОНТЕНТ */}
          <ScrollView
            className="p-6 flex-1 mb-4"
            showsVerticalScrollIndicator={false}
          >
            {/* ФОТО */}
            <View className="w-full h-44 bg-slate-50 rounded-[2rem] border border-slate-100 items-center justify-center overflow-hidden mb-4">
              {editingProduct.image || newPhotoUri ? (
                <View className="w-full h-full relative">
                  <Image
                    source={{ uri: newPhotoUri || editingProduct.image }}
                    className="w-full h-full"
                    resizeMode="contain"
                  />
                  <View className="absolute bottom-3 right-3 flex-row gap-2">
                    <TouchableOpacity
                      onPress={pickImage}
                      className="p-3 bg-blue-900 rounded-full shadow-lg"
                    >
                      <ImageIcon size={18} color="white" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View className="items-center gap-3">
                  <View className="w-12 h-12 bg-blue-50 rounded-full items-center justify-center">
                    <ImageIcon size={24} color="#1e3a8a" />
                  </View>
                  <Text className="text-[10px] font-black uppercase text-blue-900 tracking-widest">
                    Додати фото
                  </Text>
                  <View className="flex-row gap-2">
                    <TouchableOpacity
                      onPress={takePhoto}
                      className="px-4 py-2 bg-blue-900 rounded-xl shadow-md"
                    >
                      <Text className="text-white text-[9px] font-black uppercase">
                        Камера
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={pickImage}
                      className="px-4 py-2 bg-slate-200 rounded-xl shadow-md"
                    >
                      <Text className="text-slate-600 text-[9px] font-black uppercase">
                        Галерея
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* ПОЛЯ */}
            <View className="mb-4">
              <Text className="text-[9px] font-black text-blue-900 uppercase ml-3 mb-1">
                Назва товару
              </Text>
              <TextInput
                value={editingProduct.name}
                onChangeText={(text) =>
                  setEditingProduct((p) => ({ ...p, name: text }))
                }
                className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-blue-900"
              />
            </View>

            <View className="mb-4">
              <Text className="text-[9px] font-black text-blue-900 uppercase ml-3 mb-1">
                Об'єм / Вага
              </Text>
              <TextInput
                value={editingProduct.volume || ""}
                onChangeText={(text) =>
                  setEditingProduct((p) => ({ ...p, volume: text }))
                }
                className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-blue-900"
              />
            </View>

            {/* ЧЕКБОКС */}
            <TouchableOpacity
              onPress={() =>
                setEditingProduct((p) => ({
                  ...p,
                  is_carlsberg: !p.is_carlsberg,
                }))
              }
              className={`w-full flex-row items-center justify-between p-4 rounded-2xl border-2 mb-4 ${
                editingProduct.is_carlsberg
                  ? "border-orange-500 bg-orange-50/50"
                  : "border-slate-100 bg-white"
              }`}
            >
              <View className="flex-row items-center gap-3">
                {editingProduct.is_carlsberg ? (
                  <CheckSquare color="#f97316" size={18} />
                ) : (
                  <Square color="#cbd5e1" size={18} />
                )}
                <Text
                  className={`text-[9px] font-black uppercase tracking-tight ${editingProduct.is_carlsberg ? "text-orange-500" : "text-slate-400"}`}
                >
                  Carlsberg Group (Обмін 55д)
                </Text>
              </View>
            </TouchableOpacity>

            {/* БЛОК КІЛЬКОСТІ ТА ДАТИ */}
            {editingProduct.batches.length > 0 && (
              <View className="flex-row gap-3 mb-4">
                {/* Свайпер Кількості */}
                <View className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-4 items-center justify-center">
                  <Text className="text-[9px] font-black uppercase text-blue-900 mb-3">
                    Кількість (шт)
                  </Text>
                  <View
                    {...qtyPanResponder.panHandlers}
                    className={`relative h-24 w-16 rounded-xl border bg-white items-center justify-center shadow-sm ${
                      isDraggingQty ? "border-blue-900" : "border-slate-200"
                    }`}
                  >
                    <Text className="text-slate-300 text-xs font-black absolute top-2">
                      {Math.max(
                        0,
                        (editingProduct.batches[0].quantity || 0) + 1,
                      )}
                    </Text>
                    <Text className="text-blue-900 text-2xl font-black">
                      {editingProduct.batches[0].quantity || 0}
                    </Text>
                    <Text className="text-slate-300 text-xs font-black absolute bottom-2">
                      {Math.max(
                        0,
                        (editingProduct.batches[0].quantity || 0) - 1,
                      )}
                    </Text>
                  </View>
                </View>

                {/* Нативний вибір дати */}
                <View className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-4 items-center justify-center">
                  <Text className="text-[9px] font-black uppercase text-blue-900 mb-3">
                    Термін до
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(true)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-4 items-center shadow-sm"
                  >
                    <Text className="font-black text-blue-900 text-xs">
                      {editingProduct.batches[0].expiry_date
                        ? editingProduct.batches[0].expiry_date.split("T")[0]
                        : "Вибрати дату"}
                    </Text>
                  </TouchableOpacity>

                  {showDatePicker && (
                    <DateTimePicker
                      value={
                        editingProduct.batches[0].expiry_date
                          ? new Date(editingProduct.batches[0].expiry_date)
                          : new Date()
                      }
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                          setEditingProduct((prev) => {
                            const newBatches = [...prev.batches];
                            // Форматуємо дату в YYYY-MM-DD
                            newBatches[0] = {
                              ...newBatches[0],
                              expiry_date: selectedDate.toISOString(),
                            };
                            return { ...prev, batches: newBatches };
                          });
                        }
                      }}
                    />
                  )}
                </View>
              </View>
            )}

            {/* СПИСАННЯ */}
            <View className="p-4 bg-red-50 border border-red-100 rounded-2xl flex-row items-center justify-between mb-6">
              <View className="flex-col space-y-1">
                <Text className="text-[9px] font-black uppercase text-red-500">
                  Протерміновано:{" "}
                  <Text className="text-red-600 text-sm">
                    {totalExpiredQuantity}
                  </Text>{" "}
                  шт
                </Text>
                <Text className="text-[8px] font-black uppercase text-red-400">
                  Списати (свайп) ↕️
                </Text>
              </View>

              <View
                {...writeOffPanResponder.panHandlers}
                className={`relative h-12 w-16 rounded-xl border bg-white items-center justify-center shadow-inner ${
                  isDraggingWriteOff
                    ? "border-red-400 bg-red-50"
                    : "border-red-100"
                }`}
              >
                <Text className="text-red-600 text-xl font-black">
                  {writeOffExpiredQty}
                </Text>
              </View>
            </View>

            {/* КНОПКА ЗБЕРЕГТИ */}
            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={savingEdit}
              className={`w-full p-5 rounded-3xl items-center justify-center mb-10 ${
                savingEdit ? "bg-slate-100" : "bg-blue-900 shadow-xl"
              }`}
            >
              <Text
                className={`font-black uppercase text-xs tracking-widest ${savingEdit ? "text-slate-400" : "text-white"}`}
              >
                {savingEdit ? "ОБРОБКА..." : "ЗБЕРЕГТИ ЗМІНИ"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default EditProductModal;
