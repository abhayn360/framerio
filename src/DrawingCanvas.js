// src/components/DrawingCanvas.js
import React, { useRef, useState } from 'react';
import { View, PanResponder, StyleSheet, TouchableOpacity, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export default function DrawingCanvas({ strokeColor = '#FF3B30', savedPaths = [], onSave, onCancel }) {
  const [paths, setPaths] = useState(savedPaths || []); // [{id, color, d}]
  const current = useRef(null);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const x = e.nativeEvent.locationX;
        const y = e.nativeEvent.locationY;
        current.current = [{ x, y }];
      },
      onPanResponderMove: (e) => {
        const x = e.nativeEvent.locationX;
        const y = e.nativeEvent.locationY;
        if (current.current) {
          current.current.push({ x, y });
          // re-render by creating a tmp path
          setPaths((p) => {
            const copy = [...p];
            copy[copy.length] = copy[copy.length]; // no-op to trigger render if needed
            return [...p];
          });
        }
      },
      onPanResponderRelease: () => {
        if (current.current && current.current.length) {
          const d = pointsToSvgPath(current.current);
          const newPath = { id: `${Date.now()}`, color: strokeColor, d };
          setPaths((prev) => [...prev, newPath]);
          current.current = null;
        }
      },
    })
  ).current;

  const pointsToSvgPath = (pts) => {
    if (!pts || pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      d += ` L ${p.x} ${p.y}`;
    }
    return d;
  };

  const clear = () => setPaths([]);
  const handleSave = () => onSave && onSave(paths);
  const handleCancel = () => {
    onCancel && onCancel();
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <View style={styles.canvas} {...panResponder.panHandlers}>
        <Svg style={{ flex: 1 }}>
          {paths.map((p) => (
            <Path key={p.id} d={p.d} stroke={p.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ))}
          {current.current && current.current.length > 0 && (
            <Path d={pointsToSvgPath(current.current)} stroke={strokeColor} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          )}
        </Svg>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.ctrlBtn} onPress={clear}>
          <Text>Clear</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlBtn} onPress={handleCancel}>
          <Text>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.ctrlBtn, { backgroundColor: '#6D5FFD' }]} onPress={handleSave}>
          <Text style={{ color: '#fff' }}>Save</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, zIndex: 100, justifyContent: 'flex-end' },
  canvas: { ...StyleSheet.absoluteFillObject, backgroundColor: 'transparent' },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  ctrlBtn: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#eee',
    minWidth: 80,
    alignItems: 'center',
  },
});
