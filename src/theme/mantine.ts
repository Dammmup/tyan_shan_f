import { createTheme, type CSSVariablesResolver } from '@mantine/core';

/** 42 px high with 16 px text: easy to hit, and phones do not zoom into it. */
const FIELD = { defaultProps: { size: 'md' } };

export const mantineTheme = createTheme({
  primaryColor: 'teal',
  fontFamily: 'Manrope, Segoe UI, sans-serif',
  headings: {
    fontFamily: 'Fraunces, Georgia, serif',
    fontWeight: '600',
  },
  defaultRadius: 'md',
  colors: {
    teal: [
      '#e8f5f1',
      '#c5e4db',
      '#9dd0c2',
      '#72bba7',
      '#4fa78f',
      '#1f6f5b',
      '#185a4a',
      '#143d34',
      '#0f2f28',
      '#0a1f1a',
    ],
    // The same warm greys as the staff screens, not the library's blue ones.
    gray: [
      '#faf7f1',
      '#ebe4d8',
      '#e0d8ca',
      '#d4cbbd',
      '#b9b0a2',
      '#68746d',
      '#55625b',
      '#414c46',
      '#2b352f',
      '#1c2a24',
    ],
  },
  primaryShade: 5,
  components: {
    Badge: { defaultProps: { size: 'lg', tt: 'none' } },
    Table: { defaultProps: { stripedColor: '#f3ede1', borderColor: '#e0d8ca' } },
    Button: {
      defaultProps: { radius: 'md', size: 'md' },
    },
    ActionIcon: { defaultProps: { size: 42 } },
    TextInput: FIELD,
    PasswordInput: FIELD,
    NumberInput: FIELD,
    Select: FIELD,
    MultiSelect: FIELD,
    Textarea: FIELD,
    Checkbox: FIELD,
    Switch: FIELD,
    SegmentedControl: FIELD,
    Modal: {
      defaultProps: {
        centered: true,
        radius: 'lg',
        overlayProps: { backgroundOpacity: 0.45, blur: 4 },
      },
    },
    Paper: {
      defaultProps: { radius: 'lg' },
    },
  },
});

/** Small print on a pale badge: the library's orange and red are too faint. */
export const mantineVariables: CSSVariablesResolver = () => ({
  variables: {},
  dark: {},
  light: {
    '--mantine-color-orange-light-color': '#874300',
    '--mantine-color-red-light-color': '#a1121d',
    '--mantine-color-teal-light-color': '#14503f',
  },
});
