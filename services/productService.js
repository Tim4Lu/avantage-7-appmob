import { supabase } from '../supabaseClient';

export const getProducts = async () => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      // Якщо треба, додаємо сортування
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Supabase помилка:", error.message);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error("Помилка завантаження товарів:", error);
    return [];
  }
};