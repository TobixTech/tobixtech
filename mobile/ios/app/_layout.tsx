import {SessionActionsProvider} from "../src/account/session-actions"
import "../src/study-progress/background"
import { Stack } from "expo-router"
import { SQLiteProvider } from "expo-sqlite"
import { StatusBar } from "expo-status-bar"
import { Suspense } from "react"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { initDatabase } from "../src/local"
import {useReduceMotion} from "../src/campus/screen-motion"
import { colors, light } from "../src/theme"
import { PushRuntime } from "../src/push-runtime"

import { AppUpdateProvider } from "../src/updates/runtime"

import { UnibixLoader } from "../src/unibix-loader"

export default function RootLayout() {
  const reduce=useReduceMotion()
  return <SafeAreaProvider><Suspense fallback={<UnibixLoader/>}>
    <SQLiteProvider databaseName="unibix.db" onInit={initDatabase} useSuspense>
      <PushRuntime><AppUpdateProvider>
        <StatusBar style={light?"dark":"light"} />
        <SessionActionsProvider><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.bg},animation:reduce?"none":"fade_from_bottom"}}/></SessionActionsProvider>
      </AppUpdateProvider></PushRuntime>
    </SQLiteProvider>
  </Suspense></SafeAreaProvider>
}
