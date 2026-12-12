import { Appearance } from "react-native";

// Dark mode is switched off for now. Every screen reads its colour scheme from
// React Native's Appearance (directly, through nativewind, or via
// hooks/useColorScheme), so forcing it to "light" here keeps the whole app
// light whatever the device is set to.
// To bring dark mode back: set LOCK_LIGHT_MODE to false and change
// "userInterfaceStyle" in app.json from "light" back to "automatic".
export const LOCK_LIGHT_MODE = true;

if (LOCK_LIGHT_MODE) {
  Appearance.setColorScheme("light");
}
