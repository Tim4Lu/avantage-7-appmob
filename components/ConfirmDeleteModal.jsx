import React from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

const ConfirmDeleteModal = ({ isOpen, onClose, onConfirm }) => {
  // У React Native Modal сам керує видимістю через проп visible,
  // але залишаємо твою перевірку для підстраховки.
  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      transparent={true}
      animationType="fade" // Додав плавну анімацію згасання
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center p-6 bg-blue-900/40">
        <View className="bg-white w-full max-w-sm rounded-[3rem] p-8 shadow-2xl items-center flex-col gap-4">
          
          <AlertCircle size={48} color="#f97316" />
          
          <Text className="text-xl font-black text-blue-900 uppercase text-center">
            Приховати товар?
          </Text>
          
          <View className="flex-row gap-3 w-full mt-2">
            <TouchableOpacity 
              onPress={onClose} 
              activeOpacity={0.7}
              className="flex-1 py-4 rounded-2xl bg-slate-100 items-center justify-center"
            >
              <Text className="text-slate-400 font-black uppercase text-[10px]">
                Назад
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={onConfirm} 
              activeOpacity={0.7}
              className="flex-1 py-4 rounded-2xl bg-blue-900 items-center justify-center shadow-lg"
            >
              <Text className="text-white font-black uppercase text-[10px]">
                Прибрати
              </Text>
            </TouchableOpacity>
          </View>

        </View>
      </View>
    </Modal>
  );
};

export default ConfirmDeleteModal;