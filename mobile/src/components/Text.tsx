import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';

/** Poppins files registered in the root layout, one per weight. */
export const FONT_FAMILIES = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  extrabold: 'Poppins_800ExtraBold',
} as const;

/** Custom fonts have one file per weight, so `fontWeight` is translated into a family. */
export function fontFamilyFor(style: TextStyle | undefined): string {
  const weight = String(style?.fontWeight ?? '400');
  if (weight === 'bold' || weight === '700') return FONT_FAMILIES.bold;
  if (weight === '800' || weight === '900') return FONT_FAMILIES.extrabold;
  if (weight === '600') return FONT_FAMILIES.semibold;
  if (weight === '500') return FONT_FAMILIES.medium;
  return FONT_FAMILIES.regular;
}

function withFont(style: TextProps['style']) {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  // fontWeight must be neutral, otherwise Android fakes bold on top of the bold file.
  return [style, { fontFamily: flat.fontFamily ?? fontFamilyFor(flat), fontWeight: 'normal' as const }];
}

export function Text({ style, ...props }: TextProps) {
  return <RNText {...props} style={withFont(style)} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <RNTextInput {...props} style={withFont(style)} />;
}
