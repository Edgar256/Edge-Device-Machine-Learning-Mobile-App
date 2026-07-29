import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AnimatedPressable} from './AnimatedPressable';
import {AppLogo} from './AppLogo';
import {shadow, theme} from '../theme';

type Slide = {
  icon: string;
  title: string;
  description: string;
  accent: string;
};

const SLIDES: Slide[] = [
  {
    icon: 'logo',
    title: 'Welcome to Malaria Clinical Assistant',
    description:
      'A mobile screening tool built for frontline health workers — designed to work offline in the field.',
    accent: theme.colors.primary,
  },
  {
    icon: '📋',
    title: 'Capture structured patient data',
    description:
      'Record demographics, symptoms, severity indicators, and epidemiological risk factors in a guided clinical form.',
    accent: theme.colors.accent,
  },
  {
    icon: '🧠',
    title: 'AI-assisted diagnosis',
    description:
      'Run machine learning inference on patient data and receive actionable recommendations when malaria is suspected.',
    accent: theme.colors.primaryDark,
  },
];

type Props = {
  onComplete: () => void;
};

export function WelcomeScreens({onComplete}: Props) {
  const {width} = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.6)).current;
  const iconOpacity = useRef(new Animated.Value(0)).current;

  const isLast = index === SLIDES.length - 1;
  const slide = SLIDES[index];

  useEffect(() => {
    fade.setValue(0);
    slideX.setValue(28);
    iconScale.setValue(0.6);
    iconOpacity.setValue(0);

    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.spring(slideX, {
        toValue: 0,
        useNativeDriver: true,
        speed: 14,
        bounciness: 5,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 12,
        bounciness: 8,
      }),
      Animated.timing(iconOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, iconOpacity, iconScale, index, slideX]);

  const goNext = () => {
    if (isLast) {
      onComplete();
      return;
    }
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(slideX, {
        toValue: -24,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => setIndex(i => i + 1));
  };

  const skip = () => onComplete();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Dot key={i} active={i === index} />
          ))}
        </View>
        <AnimatedPressable onPress={skip} style={styles.skipBtn} scaleTo={0.94}>
          <Text style={styles.skipText}>Skip</Text>
        </AnimatedPressable>
      </View>

      <Animated.View
        style={[
          styles.content,
          {opacity: fade, transform: [{translateX: slideX}]},
        ]}>
        <Animated.View
          style={[
            styles.iconRing,
            {
              backgroundColor: `${slide.accent}18`,
              borderColor: `${slide.accent}40`,
              opacity: iconOpacity,
              transform: [{scale: iconScale}],
            },
          ]}>
          {slide.icon === 'logo' ? (
            <AppLogo width={96} />
          ) : (
            <Text style={styles.icon}>{slide.icon}</Text>
          )}
        </Animated.View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.description}>{slide.description}</Text>
      </Animated.View>

      <View style={styles.footer}>
        <AnimatedPressable
          style={[styles.nextBtn, {width: width - theme.spacing.md * 2}]}
          onPress={goNext}
          scaleTo={0.97}>
          <Text style={styles.nextText}>{isLast ? 'Get Started' : 'Next'}</Text>
        </AnimatedPressable>
        <Text style={styles.stepLabel}>
          {index + 1} of {SLIDES.length}
        </Text>
      </View>
    </SafeAreaView>
  );
}

function Dot({active}: {active: boolean}) {
  const widthAnim = useRef(new Animated.Value(active ? 22 : 8)).current;

  useEffect(() => {
    Animated.spring(widthAnim, {
      toValue: active ? 22 : 8,
      useNativeDriver: false,
      speed: 20,
      bounciness: 6,
    }).start();
  }, [active, widthAnim]);

  return (
    <Animated.View
      style={[
        styles.dot,
        active && styles.dotActive,
        {width: widthAnim},
      ]}
    />
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.border,
  },
  dotActive: {
    backgroundColor: theme.colors.primary,
  },
  skipBtn: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  iconRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: theme.spacing.lg,
    ...shadow.card,
  },
  icon: {
    fontSize: 52,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.text,
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 34,
    marginBottom: theme.spacing.md,
  },
  description: {
    fontSize: 16,
    lineHeight: 25,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  nextBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 18,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...shadow.button,
  },
  nextText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  stepLabel: {
    marginTop: theme.spacing.sm + 4,
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
