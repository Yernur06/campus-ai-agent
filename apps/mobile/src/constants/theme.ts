import type { TextStyle, ViewStyle } from 'react-native';

export type ThemeName = 'light' | 'dark';

type TypographyToken = {
  fontSize: number;
  lineHeight: number;
  fontWeight: NonNullable<TextStyle['fontWeight']>;
  letterSpacing?: number;
};

type ShadowToken = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOpacity' | 'shadowRadius' | 'shadowOffset' | 'elevation'
>;

export type Theme = {
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    primary: string;
    accent: string;
    text: string;
    textMuted: string;
    border: string;
    success: string;
    warning: string;
    danger: string;
    info: string;
    surfaceMuted: string;
    primaryPressed: string;
    mutedText: string;
    placeholder: string;
    error: string;
    disabled: string;
    selected: string;
    newBadge: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
  typography: {
    title: TypographyToken;
    subtitle: TypographyToken;
    body: TypographyToken;
    caption: TypographyToken;
    numeric: TypographyToken;
  };
  shadows: {
    subtle: ShadowToken;
    card: ShadowToken;
    floating: ShadowToken;
  };
};

const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32, xxl: 40 };
const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 };
const typography = {
  title: { fontSize: 30, lineHeight: 38, fontWeight: '700' },
  subtitle: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  numeric: { fontSize: 32, lineHeight: 38, fontWeight: '700' }
} satisfies Theme['typography'];

export const themes: Record<ThemeName, Theme> = {
  light: {
    colors: {
      background: '#F4F7FA',
      surface: '#FFFFFF',
      surfaceAlt: '#EAF0F5',
      primary: '#17324D',
      accent: '#876000',
      text: '#152839',
      textMuted: '#526579',
      border: '#D8E1EA',
      success: '#166534',
      warning: '#875500',
      danger: '#B42318',
      info: '#155E8B',
      surfaceMuted: '#EAF0F5',
      primaryPressed: '#274A67',
      mutedText: '#526579',
      placeholder: '#526579',
      error: '#B42318',
      disabled: '#E5EBF1',
      selected: '#E3EBF3',
      newBadge: '#876000'
    },
    spacing,
    radius,
    typography,
    shadows: {
      subtle: {
        shadowColor: '#0B1E2E',
        shadowOpacity: 0.04,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1
      },
      card: {
        shadowColor: '#0B1E2E',
        shadowOpacity: 0.07,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
        elevation: 3
      },
      floating: {
        shadowColor: '#0B1E2E',
        shadowOpacity: 0.12,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6
      }
    }
  },
  dark: {
    colors: {
      background: '#0C1824',
      surface: '#132537',
      surfaceAlt: '#1B3043',
      primary: '#D5AF55',
      accent: '#E7C978',
      text: '#F2F6FA',
      textMuted: '#B6C5D2',
      border: '#31475B',
      success: '#6FD6A2',
      warning: '#F2C562',
      danger: '#FF8A80',
      info: '#88C8F0',
      surfaceMuted: '#1B3043',
      primaryPressed: '#B8933F',
      mutedText: '#B6C5D2',
      placeholder: '#B6C5D2',
      error: '#FF8A80',
      disabled: '#253544',
      selected: '#243B4F',
      newBadge: '#E7C978'
    },
    spacing,
    radius,
    typography,
    shadows: {
      subtle: {
        shadowColor: '#000000',
        shadowOpacity: 0.18,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1
      },
      card: {
        shadowColor: '#000000',
        shadowOpacity: 0.24,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
        elevation: 3
      },
      floating: {
        shadowColor: '#000000',
        shadowOpacity: 0.32,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6
      }
    }
  }
};
