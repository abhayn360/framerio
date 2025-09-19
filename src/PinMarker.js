// src/components/PinMarker.js
import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function PinMarker({ color = '#FF3B30' }) {
  return (
    <View style={[styles.outer, { backgroundColor: color }]}>
      <View style={styles.inner} />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  inner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
});
