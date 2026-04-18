import "../global.css"; // Шлях до твого CSS файлу
import { Stack } from "expo-router";

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}