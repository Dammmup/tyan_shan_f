import type { ThemeConfig } from 'antd';

export const appTheme: ThemeConfig = {
  token: {
    colorPrimary: '#1f6f5b',
    colorInfo: '#1f6f5b',
    colorSuccess: '#3d8b6e',
    colorWarning: '#c48a3a',
    colorError: '#b54a3a',
    colorBgBase: '#f3efe7',
    colorBgContainer: '#faf7f1',
    colorBgElevated: '#faf7f1',
    colorBgLayout: '#ebe4d8',
    colorText: '#1c2a24',
    // Quiet texts are still meant to be read: 4.5:1 or better on every surface.
    colorTextSecondary: '#55625b',
    colorTextTertiary: '#55625b',
    colorTextDescription: '#55625b',
    colorTextPlaceholder: '#68746d',
    // Worked out by the library from a dark green, these came out muddy.
    colorInfoBg: '#e1efea',
    colorInfoBorder: '#9cc9bb',
    colorSuccessBg: '#e3f2e8',
    colorSuccessBorder: '#a0cfb3',
    colorBorder: '#d4cbbd',
    borderRadius: 10,
    fontFamily: "'Manrope', 'Segoe UI', sans-serif",
    fontSize: 15,
    controlHeight: 40,
    controlHeightLG: 48,
  },
  components: {
    Layout: {
      headerBg: '#143d34',
      siderBg: '#163f35',
      bodyBg: '#ebe4d8',
      triggerBg: '#1f6f5b',
    },
    Menu: {
      darkItemBg: '#163f35',
      darkSubMenuItemBg: '#12342c',
      darkItemSelectedBg: '#1f6f5b',
      darkItemHoverBg: '#1a5246',
    },
    Button: {
      primaryShadow: 'none',
      fontWeight: 600,
    },
    Card: {
      headerFontSize: 16,
    },
  },
};
