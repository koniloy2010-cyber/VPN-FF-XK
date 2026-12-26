package com.sonicsync.pro.imo.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sonicsync.pro.imo.SonicSyncApplication
import com.sonicsync.pro.imo.engine.OperatingMode

@Composable
fun SonicSyncApp(
    app: SonicSyncApplication,
    onStartService: () -> Unit,
    onStopService: () -> Unit,
    onLaunchOverlay: () -> Unit
) {
    val running by app.engineRunning.collectAsState()
    val profile by app.currentProfile.collectAsState()
    val logs by app.database.routingLogDao().observeRecent().collectAsState(initial = emptyList())
    var selectedTab by remember { mutableIntStateOf(0) }
    val tabs = listOf("Dashboard", "Effects", "Logs")

    Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(16.dp)
        ) {
            Text("SonicSync Pro", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF1F5F9))
            Text(
                "IMO Ultimate Edition · ${app.activeModeLabel}",
                fontSize = 12.sp,
                color = if (app.rootCheck.recommendedMode == OperatingMode.ROOT_REQUIRED_BELOW_15) Color(0xFFF59E0B) else Color(0xFF94A3B8)
            )
            Spacer(Modifier.height(12.dp))

            TabRow(selectedTabIndex = selectedTab, containerColor = Color(0xFF111318)) {
                tabs.forEachIndexed { idx, label ->
                    Tab(selected = selectedTab == idx, onClick = { selectedTab = idx }, text = { Text(label) })
                }
            }
            Spacer(Modifier.height(16.dp))

            when (selectedTab) {
                0 -> {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = Color(0xFF111318),
                        border = BorderStroke(1.dp, Color(0xFF232732))
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(
                                text = if (app.rootCheck.recommendedMode == OperatingMode.ROOT_REQUIRED_BELOW_15)
                                    "Root Required on Android 14 and Below"
                                else "Engine Mode Ready",
                                fontWeight = FontWeight.SemiBold,
                                color = if (app.rootCheck.recommendedMode == OperatingMode.ROOT_REQUIRED_BELOW_15) Color(0xFFF59E0B) else Color(0xFF10B981)
                            )
                            Text(app.rootCheck.summary, fontSize = 13.sp, color = Color(0xFF94A3B8))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { if (running) onStopService() else onStartService() }) {
                                    Text(if (running) "Stop Engine" else "Start Engine")
                                }
                                OutlinedButton(onClick = { app.applyImoOptimized() }) {
                                    Text("IMO Optimized")
                                }
                                OutlinedButton(onClick = onLaunchOverlay) {
                                    Text("Overlay")
                                }
                            }
                        }
                    }
                }
                1 -> {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Master Gain: ${"%.2f".format(profile.masterGain)}x", fontFamily = FontFamily.Monospace)
                        Slider(
                            value = profile.masterGain,
                            onValueChange = { app.updateMasterGain(it) },
                            valueRange = 0f..1.5f
                        )
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Noise Gate")
                            Switch(checked = profile.gateEnabled, onCheckedChange = { app.applyProfile(profile.copy(gateEnabled = it)) })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Compressor & Limiter")
                            Switch(checked = profile.compressorEnabled, onCheckedChange = { app.applyProfile(profile.copy(compressorEnabled = it)) })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Echo")
                            Switch(checked = profile.echoEnabled, onCheckedChange = { app.applyProfile(profile.copy(echoEnabled = it)) })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Reverb")
                            Switch(checked = profile.reverbEnabled, onCheckedChange = { app.applyProfile(profile.copy(reverbEnabled = it)) })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Robot Voice")
                            Switch(checked = profile.robotEnabled, onCheckedChange = { app.applyProfile(profile.copy(robotEnabled = it)) })
                        }
                    }
                }
                2 -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(logs) { log ->
                            Text(
                                "[${log.level}] ${log.mode} · ${log.tag}: ${log.message}",
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                                color = if (log.level == "ERROR") Color(0xFFEF4444) else if (log.level == "WARN") Color(0xFFF59E0B) else Color(0xFF94A3B8)
                            )
                        }
                    }
                }
            }
        }
    }
}
