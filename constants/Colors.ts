/**
 * Nine Half (9 1/2) Color Palette
 * Visual Identity: Dark Premium Streetwear
 * * Primary: Orange/Gold (#F59E0B)
 * Background: Deep Navy/Black (#0A0F1E)
 * Surface: Slate (#1E293B)
 */

const primaryBrand = '#F59E0B';
const primaryBrandDark = '#D97706';
const secondaryBrand = '#0EA5E9';

const backgroundLight = '#FFFFFF';
const backgroundDark = '#0A0F1E';

const surfaceLight = '#F8FAFC';
const surfaceDark = '#1E293B';

export const Colors = {
  light: {
    text: '#0F172A',
    background: backgroundLight,
    tint: primaryBrand,
    icon: '#64748B',
    tabIconDefault: '#94A3B8',
    tabIconSelected: primaryBrand,
    border: '#E2E8F0',
    card: surfaceLight,
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
  },
  dark: {
    text: '#F1F5F9',
    background: backgroundDark,
    tint: primaryBrand,
    icon: '#94A3B8',
    tabIconDefault: '#475569',
    tabIconSelected: primaryBrand,
    border: 'rgba(255, 255, 255, 0.1)',
    card: surfaceDark,
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
  },
};