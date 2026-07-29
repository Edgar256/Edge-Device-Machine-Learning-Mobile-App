import React from 'react';
import {Image, ImageStyle, StyleProp, StyleSheet, View} from 'react-native';

const logo = require('../../assets/images/mca-logo.png');

type Props = {
  width?: number;
  style?: StyleProp<ImageStyle>;
};

export function AppLogo({width = 88, style}: Props) {
  return (
    <View style={styles.wrap}>
      <Image
        source={logo}
        style={[{width, height: width}, style]}
        resizeMode="contain"
        accessibilityLabel="Malaria Clinical Assistant logo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
});
