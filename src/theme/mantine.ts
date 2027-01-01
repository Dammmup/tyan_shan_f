import { createTheme } from '@mantine/core';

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
  },
  primaryShade: 5,
  components: {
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
