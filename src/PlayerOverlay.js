import React, { useState } from 'react';
import { View, Pressable, TouchableOpacity, StyleSheet, Text } from 'react-native';

/**
 * PlayerOverlay
 * - Full overlay over video
 * - Captures taps on video frame and converts to relative (0–1) coords
 * - Shows controls: Play/Pause, Add Comment, Toggle Drawing
 *
 * Props:
 *  - status: video playback status
 *  - onPlayPause: fn() -> toggle play/pause
 *  - onAddComment: fn() -> open comment modal
 *  - onToggleDrawing: fn() -> toggle drawing mode
 *  - onTap: fn(xPct, yPct) -> fired when tapping on video frame
 */
export default function PlayerOverlay({
  status = {},
  onPlayPause,
  onAddComment,
  onToggleDrawing,
  onTap,
}) {
  const [layout, setLayout] = useState({ width: 1, height: 1 });

  const handlePress = (e) => {
    const { locationX, locationY } = e.nativeEvent;
    const { width, height } = layout;
    const xPct = Math.max(0, Math.min(1, locationX / width));
    const yPct = Math.max(0, Math.min(1, locationY / height));
    onTap?.(xPct, yPct);
  };

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* Tap capture layer */}
      <Pressable
        style={styles.pressArea}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setLayout({ width, height });
        }}
        onPress={handlePress}
      />

      {/* Controls */}
      <View style={styles.topRow} pointerEvents="box-none">
        <TouchableOpacity
          onPress={onPlayPause}
          style={styles.smallBtn}
          accessibilityLabel="Play or Pause"
        >
          <Text style={styles.btnText}>{status?.isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onAddComment}
          style={styles.smallBtn}
          accessibilityLabel="Add Comment"
        >
          <Text style={styles.btnText}>💬</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onToggleDrawing}
          style={styles.smallBtn}
          accessibilityLabel="Toggle Drawing"
        >
          <Text style={styles.btnText}>✏️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  pressArea: {
    ...StyleSheet.absoluteFillObject,
  },
  topRow: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  smallBtn: {
    marginRight: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 16,
    lineHeight: 18,
  },
});
