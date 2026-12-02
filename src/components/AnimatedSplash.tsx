import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  // Car drive-in, suspension bounce, and drive-out
  const carX = useRef(new Animated.Value(-180)).current;
  const carOpacity = useRef(new Animated.Value(0)).current;
  const carBounceY = useRef(new Animated.Value(0)).current;

  // Animated road speed lines under the car
  const roadLine1X = useRef(new Animated.Value(60)).current;
  const roadLine2X = useRef(new Animated.Value(120)).current;

  // EvAtlas name reveal
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(16)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Car drives smoothly into center
    Animated.parallel([
      Animated.timing(carOpacity, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.spring(carX, {
        toValue: 0,
        friction: 7,
        tension: 48,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Subtle EV suspension bobbing loop
    const bounceAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(carBounceY, {
          toValue: -4,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(carBounceY, {
          toValue: 1.5,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    bounceAnim.start();

    // 3. Speed dashes sliding backward under tires
    const roadAnim1 = Animated.loop(
      Animated.timing(roadLine1X, {
        toValue: -140,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const roadAnim2 = Animated.loop(
      Animated.timing(roadLine2X, {
        toValue: -140,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    roadAnim1.start();
    roadAnim2.start();

    // 4. Reveal "EvAtlas" name cleanly right after car arrives
    Animated.sequence([
      Animated.delay(320),
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // 5. Cyan road progress bar sweep
    Animated.timing(barProgress, {
      toValue: 1,
      duration: 1800,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // 6. Car accelerates forward & splash fades out into the app
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(carX, {
          toValue: 220,
          duration: 420,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 420,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        bounceAnim.stop();
        roadAnim1.stop();
        roadAnim2.stop();
        onFinish();
      });
    }, 2050);

    return () => {
      clearTimeout(exitTimer);
      bounceAnim.stop();
      roadAnim1.stop();
      roadAnim2.stop();
    };
  }, []);

  const barWidth = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
      <View style={styles.centerContent}>
        {/* Animated Car Graphic */}
        <Animated.View
          style={[
            styles.carContainer,
            {
              opacity: carOpacity,
              transform: [{ translateX: carX }, { translateY: carBounceY }],
            },
          ]}
        >
          <Image
            source={require('../../assets/images/splash-car.png')}
            style={styles.carImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Animated Road Streaks */}
        <View style={styles.roadLane}>
          <Animated.View
            style={[
              styles.speedDash,
              { width: 34, backgroundColor: '#23C9D0', transform: [{ translateX: roadLine1X }] },
            ]}
          />
          <Animated.View
            style={[
              styles.speedDash,
              { width: 20, backgroundColor: '#111827', opacity: 0.2, transform: [{ translateX: roadLine2X }] },
            ]}
          />
        </View>

        {/* EvAtlas App Name */}
        <Animated.View
          style={[
            styles.brandContainer,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleY }],
            },
          ]}
        >
          <Text style={styles.brandText}>
            Ev<Text style={styles.brandHighlight}>Atlas</Text>
          </Text>
          <Text style={styles.brandSub}>SMART EV CHARGING & NAVIGATION</Text>
        </Animated.View>

        {/* Minimalist Bottom Loading Track */}
        <Animated.View style={[styles.progressTrack, { opacity: titleOpacity }]}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 32,
  },
  carContainer: {
    width: 210,
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carImage: {
    width: 195,
    height: 145,
  },
  roadLane: {
    width: 220,
    height: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -12,
    marginBottom: 18,
  },
  speedDash: {
    height: 3.5,
    borderRadius: 2,
    marginHorizontal: 8,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  brandText: {
    fontSize: 38,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: 0.5,
  },
  brandHighlight: {
    color: '#23C9D0',
  },
  brandSub: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 1.8,
  },
  progressTrack: {
    width: 150,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#23C9D0',
  },
});
