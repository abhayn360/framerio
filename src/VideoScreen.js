// src/screens/VideoScreen.js
import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  StyleSheet,
  Image,
  PanResponder,
  Dimensions,
  Platform,
} from 'react-native';
import Video from 'react-native-video';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DrawingCanvas from './DrawingCanvas';
import PinMarker from './PinMarker';

const STORAGE_KEY = 'frameio-data-v1';
const SAMPLE_VIDEO = 'https://www.w3schools.com/html/mov_bbb.mp4';

export default function VideoScreen() {
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  const [paused, setPaused] = useState(true);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [comments, setComments] = useState([]);
  const [pins, setPins] = useState([]);
  const [drawings, setDrawings] = useState([]);
  const [composerText, setComposerText] = useState('');
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pendingPin, setPendingPin] = useState(null);
  const [selectedColor, setSelectedColor] = useState('#FF3B30');
  const [showDrawing, setShowDrawing] = useState(false);

  const [videoLayout, setVideoLayout] = useState({
    width: 0,
    height: 0,
    x: 0,
    y: 0,
  });

  // Load saved
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem(STORAGE_KEY);
        if (s) {
          const parsed = JSON.parse(s);
          setComments(parsed.comments || []);
          setPins(parsed.pins || []);
          setDrawings(parsed.drawings || []);
        }
      } catch (e) {
        console.warn('load failed', e);
      }
    })();
  }, []);

  // Save helper
  const saveAll = async (c = comments, p = pins, d = drawings) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ comments: c, pins: p, drawings: d }),
      );
    } catch (e) {
      console.warn('save failed', e);
    }
  };

  // Format time mm:ss
  const formatTime = (s = 0) => {
    const mm = Math.floor(s / 60);
    const ss = Math.floor(s % 60)
      .toString()
      .padStart(2, '0');
    return `${mm}:${ss}`;
  };

  // Tap to add pin
  const handleTapOnVideo = evt => {
    if (showDrawing) return;
    const { locationX, locationY } = evt.nativeEvent;
    const { width, height } = videoLayout;
    if (!width || !height) return;

    const xPct = locationX / width;
    const yPct = locationY / height;

    const pin = {
      id: `${Date.now()}`,
      xPct,
      yPct,
      time: currentTime,
      color: selectedColor,
    };
    setPendingPin(pin);
    setPinModalVisible(true);
  };

  // Confirm pin & comment
  const addPinAndComment = commentText => {
    if (!pendingPin) return;
    const updatedPins = [...pins, pendingPin];
    setPins(updatedPins);

    const c = {
      id: `c-${Date.now()}`,
      text: commentText || 'Pinned comment',
      time: pendingPin.time,
      pinId: pendingPin.id,
      author: 'You',
    };
    const updatedComments = [...comments, c];
    setComments(updatedComments);

    setPendingPin(null);
    setPinModalVisible(false);
    saveAll(updatedComments, updatedPins, drawings);
  };

  // Normal comment
  const addComment = () => {
    if (!composerText.trim()) return;
    const c = {
      id: `c-${Date.now()}`,
      text: composerText,
      time: currentTime,
      pinId: null,
      author: 'You',
    };
    const updated = [...comments, c];
    setComments(updated);
    setComposerText('');
    saveAll(updated, pins, drawings);
  };

  // Seek
  const seekTo = time => {
    if (!videoRef.current) return;
    try {
      videoRef.current.seek(time);
    } catch (e) {
      console.warn(e);
    }
  };

  // Drawing save
  const onSaveDrawing = paths => {
    setDrawings(paths);
    saveAll(comments, pins, paths);
    setShowDrawing(false);
  };

  // Pan scrubbing
  const pan = useRef({ dragging: false, startX: 0, startTime: 0 }).current;
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: evt => {
      pan.dragging = true;
      pan.startX = evt.nativeEvent.pageX;
      pan.startTime = currentTime;
      setPaused(true);
    },
    onPanResponderMove: (evt, gestureState) => {
      if (!pan.dragging) return;
      const dx = gestureState.dx;
      const screenWidth = Dimensions.get('window').width;
      const deltaSecs = (dx / screenWidth) * Math.max(10, duration);
      let newT = pan.startTime + deltaSecs;
      if (newT < 0) newT = 0;
      if (newT > duration) newT = duration;
      setCurrentTime(newT);
      if (videoRef.current) videoRef.current.seek(newT);
    },
    onPanResponderRelease: () => {
      pan.dragging = false;
      setPaused(false);
    },
    onShouldBlockNativeResponder: () => false,
  });

  const onVideoLayout = e => {
    const { width, height, x, y } = e.nativeEvent.layout;
    setVideoLayout({ width, height, x, y });
  };

  const removeComment = commentId => {
    const updatedComments = comments.filter(c => c.id !== commentId);
    setComments(updatedComments);
    saveAll(updatedComments, pins, drawings);
  };

  const removePin = pinId => {
    const updatedPins = pins.filter(p => p.id !== pinId);
    const updatedComments = comments.map(c =>
      c.pinId === pinId ? { ...c, pinId: null } : c,
    );
    setPins(updatedPins);
    setComments(updatedComments);
    saveAll(updatedComments, updatedPins, drawings);
  };

  const onLoad = meta => setDuration(meta.duration || 0);
  const onProgress = progress => setCurrentTime(progress.currentTime);

  const renderPinMarkers = () =>
    pins.map(p => {
      const left = videoLayout.width * p.xPct - 12;
      const top = videoLayout.height * p.yPct - 12;
      return (
        <TouchableOpacity
          key={p.id}
          style={[styles.pinWrapper, { left, top }]}
          onPress={() => seekTo(p.time)}
          onLongPress={() => removePin(p.id)}
        >
          <PinMarker color={p.color} />
        </TouchableOpacity>
      );
    });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Nothing 1.4 Launch</Text>
      </View>

      {/* Video */}
      <View style={styles.videoContainer}>
        <View
          style={styles.videoInner}
          onLayout={onVideoLayout}
          ref={containerRef}
          {...panResponder.panHandlers}
        >
          <Video
            ref={videoRef}
            source={{ uri: SAMPLE_VIDEO }}
            style={styles.video}
            paused={paused}
            resizeMode="contain"
            onLoad={onLoad}
            onProgress={onProgress}
          />
          <TouchableOpacity
            activeOpacity={1}
            style={styles.overlayTouchable}
            onPress={handleTapOnVideo}
          />
          {videoLayout.width > 0 && renderPinMarkers()}
          {showDrawing && (
            <DrawingCanvas
              strokeColor={selectedColor}
              savedPaths={drawings}
              onSave={paths => onSaveDrawing(paths)}
              onCancel={() => setShowDrawing(false)}
            />
          )}
          <View style={styles.inlineControls}>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => setPaused(v => !v)}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>
                {paused ? 'Play' : 'Pause'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.timeText}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </Text>
          </View>
        </View>
      </View>

      {/* Comments */}
      <View style={styles.commentsWrap}>
        <FlatList
          data={comments.sort((a, b) => a.time - b.time)}
          keyExtractor={i => i.id}
          renderItem={({ item }) => {
            const isActive = Math.abs(item.time - currentTime) < 1; // highlight near current time
            return (
              <TouchableOpacity
                style={[
                  styles.commentItem,
                  isActive ? styles.activeComment : null,
                ]}
                onPress={() => seekTo(item.time)}
              >
                {/* Timestamp label */}
                <Text style={styles.timestampLabel}>
                  {formatTime(item.time)}
                </Text>

                {/* Comment content */}
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.commentAuthor}>{item.author}</Text>
                  <Text style={styles.commentText}>{item.text}</Text>
                  <TouchableOpacity onPress={() => removeComment(item.id)}>
                    <Text style={styles.removeText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Composer */}
      <View style={styles.composer}>
        <View style={styles.timeBadge}>
          <Text style={styles.timeIcon}>🕒</Text>
          <Text style={styles.timeTextDark}>{formatTime(currentTime)}</Text>
        </View>
        <TextInput
          value={composerText}
          onChangeText={setComposerText}
          placeholder="Write your comment here"
          placeholderTextColor="#999"
          style={styles.input}
        />
        <TouchableOpacity
          style={styles.commentBtn}
          onPress={addComment}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Comment</Text>
        </TouchableOpacity>
      </View>

      {/* Pin Modal */}
      <Modal visible={pinModalVisible} transparent animationType="slide">
        <View style={styles.pinModalContainer}>
          <View style={styles.pinModal}>
            <Text style={styles.modalTitle}>Add pinned comment</Text>
            <Text style={styles.modalSubtitle}>
              Timestamp: {formatTime(pendingPin?.time)}
            </Text>
            <TextInput
              placeholder="Write feedback for this frame"
              placeholderTextColor="#999"
              style={styles.pinInput}
              value={composerText}
              onChangeText={setComposerText}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 10,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  setPinModalVisible(false);
                  setPendingPin(null);
                }}
                style={[styles.modalBtn, { backgroundColor: '#eee' }]}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (pendingPin) pendingPin.color = selectedColor;
                  addPinAndComment(composerText || 'Pinned feedback');
                  setComposerText('');
                }}
                style={[styles.modalBtn, { backgroundColor: '#6D5FFD' }]}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: { fontSize: 14, fontWeight: '600', color: '#111' },

  videoContainer: { backgroundColor: '#000' },
  videoInner: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  video: { width: '100%', height: '100%' },
  overlayTouchable: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },

  inlineControls: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playBtn: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  timeText: { color: '#fff', fontWeight: '600' },

  pinWrapper: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },

  commentsWrap: { flex: 1, backgroundColor: '#fff' },
  commentItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'flex-start',
  },
  activeComment: { backgroundColor: '#f5f5ff' },
  timestampLabel: {
    backgroundColor: '#FFD60A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
    marginRight: 8,
    minWidth: 45,
    textAlign: 'center',
  },
  commentAuthor: { fontWeight: '700', color: '#111', marginBottom: 2 },
  commentText: { color: '#222' },
  removeText: { color: '#ff3b30', marginTop: 4, fontSize: 12 },

  composer: {
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  timeIcon: { marginRight: 4, fontSize: 14 },
  timeTextDark: { color: '#111', fontWeight: '600' },
  input: {
    flex: 1,
    backgroundColor: '#fafafa',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: Platform.select({ ios: 10, android: 6 }),
  },
  commentBtn: {
    backgroundColor: '#6D5FFD',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginLeft: 8,
  },

  pinModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  pinModal: {
    width: '92%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
  },
  pinInput: {
    backgroundColor: '#fafafa',
    borderRadius: 8,
    padding: 10,
    color: '#111',
  },
  modalBtn: {
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  modalTitle: { fontWeight: '700', fontSize: 16, marginBottom: 8 },
  modalSubtitle: { color: '#666', marginBottom: 12 },
});
