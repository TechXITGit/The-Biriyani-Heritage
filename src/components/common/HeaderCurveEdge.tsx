import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '@/store/dietStore';

interface HeaderCurveEdgeProps {
  height?: number;
}

/**
 * Smooth U-shaped ("U" bowl) curvy bottom header border with a slight
 * asymmetric tilt (starting lower on left, dipping deep in a U, rising higher on right).
 */
export const HeaderCurveEdge: React.FC<HeaderCurveEdgeProps> = ({
  height = 34,
}) => {
  const theme = useAppTheme();

  const accentStroke =
    theme.brandId === 'bawaal'
      ? '#FFC928'
      : theme.brandId === 'crave-it'
      ? '#1C1917'
      : theme.isVegOnly
      ? '#A7F3D0'
      : '#F5B4CC';

  // Smooth U-shape curve with a subtle tilt (left y=14 -> deep U bottom ~38 -> right y=4)
  const topFillPath =
    'M 0 0 L 400 0 L 400 4 C 330 44, 75 46, 0 14 Z';

  // Crisp accent ribbon hugging the U-shaped bottom edge
  const accentRibbonPath =
    'M 0 14 C 75 46, 330 44, 400 4 L 400 8.5 C 330 48.5, 75 50.5, 0 18.5 Z';

  return (
    <View style={[styles.container, { height, backgroundColor: theme.background }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 50"
        preserveAspectRatio="none"
      >
        <Path d={accentRibbonPath} fill={accentStroke} opacity={0.9} />
        <Path d={topFillPath} fill={theme.headerBg} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    marginTop: -1,
  },
});
