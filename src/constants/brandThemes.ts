import { BrandId } from '@/types/menu';
import { Palette } from '@/constants/theme';

export interface BrandMeta {
  id: BrandId;
  shortName: string;
  name: string;
  tagline: string;
  subtitle: string;
  websiteUrl: string;
  badgeText: string;
  iconName: 'crown' | 'lightning-bolt' | 'fire';
  tabBgActive: string;
  tabTextActive: string;
  tabIconActive: string;
  tabBorderActive: string;
}

export const BRAND_ORDER: BrandId[] = ['tbh', 'crave-it', 'bawaal'];

export const BRAND_META: Record<BrandId, BrandMeta> = {
  tbh: {
    id: 'tbh',
    shortName: 'TBH',
    name: 'The Biryani Heritage',
    tagline: 'Royal Awadhi & Dum Pukht',
    subtitle: 'Slow-cooked handi biryanis & Nawabi kebabs',
    websiteUrl: 'https://clinquant-shortbread-e4c92f.netlify.app/',
    badgeText: 'ROYAL',
    iconName: 'crown',
    tabBgActive: '#FFFFFF',
    tabTextActive: '#B94D79',
    tabIconActive: '#E36B9A',
    tabBorderActive: '#FFFFFF',
  },
  'crave-it': {
    id: 'crave-it',
    shortName: 'Crave It',
    name: 'Crave It',
    tagline: 'Bhookh lagi hai? Crave It ho jayega.',
    subtitle: '28+ Lucknow thikaane • Biryani, Pizza, Momos & Chaat',
    websiteUrl: 'https://venerable-kataifi-f7d90b.netlify.app/',
    badgeText: 'HOT',
    iconName: 'lightning-bolt',
    tabBgActive: '#1C1917',
    tabTextActive: '#FFBE0B',
    tabIconActive: '#FFBE0B',
    tabBorderActive: '#1C1917',
  },
  bawaal: {
    id: 'bawaal',
    shortName: 'Bawaal Foods',
    name: 'BAWAAAL FOOD',
    tagline: 'Khane Mein Bawaal, Taste Mein Kamaal!',
    subtitle: '57 Dishes • Tawa Kathi Rolls, Momos & Desi Chinese',
    websiteUrl: 'https://bawaal-food4.vercel.app/',
    badgeText: 'DESI',
    iconName: 'fire',
    tabBgActive: '#FFC928',
    tabTextActive: '#191512',
    tabIconActive: '#D92720',
    tabBorderActive: '#191512',
  },
};

export interface BrandThemeTokens {
  brandId: BrandId;
  isVegOnly: boolean;
  themeName: 'veg' | 'non-veg' | 'crave-it' | 'bawaal';
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  headerTitle: string;
  headerBorder: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  primaryText: string;
  charcoal: string;
  darkBg: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentGold: string;
  background: string;
  card: string;
  border: string;
  strongBorder: string;
  divider: string;
  pillActive: string;
  pillActiveText: string;
  tabActive: string;
  tabActiveIconColor: string;
  tabBarBg: string;
  tabInactive: string;
  tabInactiveLabel: string;
  badgeBg: string;
  floatingBarBg: string;
  floatingBarCta: string;
  floatingBarCtaText: string;
  heroOverlay: string;
  statusBarStyle: 'light' | 'dark';
  cardBorderWidth: number;
  ratingBadgeBg: string;
}

export function getBrandTheme(brandId: BrandId, isVegOnly: boolean): BrandThemeTokens {
  if (brandId === 'crave-it') {
    // Theme matched to https://venerable-kataifi-f7d90b.netlify.app/
    // Cream (#FFF8EC), Haldi Yellow (#FFBE0B), Deep Ink (#1C1917), Pudina Green (#0A7752), Coral Pink (#F45B84)
    return {
      brandId: 'crave-it',
      isVegOnly,
      themeName: 'crave-it',
      headerBg: '#FFBE0B',
      headerText: '#1C1917',
      headerSubtext: '#44403C',
      headerTitle: '#1C1917',
      headerBorder: '#1C1917',
      primary: '#E09F00',
      primaryDark: '#1C1917',
      primaryLight: '#FFE082',
      primarySoft: '#FFF0C2',
      primaryText: '#1C1917',
      charcoal: '#1C1917',
      darkBg: '#1C1917',
      textPrimary: '#1C1917',
      textSecondary: '#57534E',
      accent: '#F45B84',
      accentGold: '#0A7752',
      background: '#FFF8EC',
      card: '#FFFFFF',
      border: '#EFE4D2',
      strongBorder: '#1C1917',
      divider: '#EFE4D2',
      pillActive: '#1C1917',
      pillActiveText: '#FFBE0B',
      tabActive: '#1C1917',
      tabActiveIconColor: '#FFBE0B',
      tabBarBg: '#FFFFFF',
      tabInactive: '#1C1917',
      tabInactiveLabel: '#57534E',
      badgeBg: '#FFBE0B',
      floatingBarBg: '#1C1917',
      floatingBarCta: '#FFBE0B',
      floatingBarCtaText: '#1C1917',
      heroOverlay: 'rgba(28, 25, 23, 0.72)',
      statusBarStyle: 'dark',
      cardBorderWidth: 1.5,
      ratingBadgeBg: '#0A7752',
    };
  }

  if (brandId === 'bawaal') {
    // Theme matched to https://bawaal-food4.vercel.app/
    // Terracotta Poster Red (#C94A29), Chilli Red (#D92720), Haldi Yellow (#FFC928), Parchment Cream (#FFF4DF), Ink (#191512)
    return {
      brandId: 'bawaal',
      isVegOnly,
      themeName: 'bawaal',
      headerBg: '#C94A29',
      headerText: '#FFFFFF',
      headerSubtext: '#FFF4DF',
      headerTitle: '#FFFFFF',
      headerBorder: '#191512',
      primary: '#D92720',
      primaryDark: '#A81B15',
      primaryLight: '#FFC928',
      primarySoft: '#F8E9CE',
      primaryText: '#FFFFFF',
      charcoal: '#191512',
      darkBg: '#191512',
      textPrimary: '#191512',
      textSecondary: '#5C4D42',
      accent: '#FFC928',
      accentGold: '#FFC928',
      background: '#FFF4DF',
      card: '#FFF9EE',
      border: '#191512',
      strongBorder: '#191512',
      divider: '#E6D3B3',
      pillActive: '#D92720',
      pillActiveText: '#FFFFFF',
      tabActive: '#D92720',
      tabActiveIconColor: '#FFFFFF',
      tabBarBg: '#FFF9EE',
      tabInactive: '#191512',
      tabInactiveLabel: '#5C4D42',
      badgeBg: '#FFC928',
      floatingBarBg: '#191512',
      floatingBarCta: '#FFC928',
      floatingBarCtaText: '#191512',
      heroOverlay: 'rgba(25, 21, 18, 0.65)',
      statusBarStyle: 'light',
      cardBorderWidth: 1.5,
      ratingBadgeBg: '#164B35',
    };
  }

  // Default: TBH (The Biryani Heritage)
  if (isVegOnly) {
    return {
      brandId: 'tbh',
      isVegOnly: true,
      themeName: 'veg',
      headerBg: Palette.veg.primary,
      headerText: '#FFFFFF',
      headerSubtext: '#E8F8ED',
      headerTitle: '#FFFFFF',
      headerBorder: Palette.veg.primaryDark,
      primary: Palette.veg.primary,
      primaryDark: Palette.veg.primaryDark,
      primaryLight: Palette.veg.primaryLight,
      primarySoft: Palette.veg.primarySoft,
      primaryText: '#FFFFFF',
      charcoal: Palette.charcoal,
      darkBg: Palette.darkBg,
      textPrimary: Palette.textPrimary,
      textSecondary: Palette.textSecondary,
      accent: Palette.veg.accent,
      accentGold: Palette.gold,
      background: Palette.veg.background,
      card: Palette.cardBg,
      border: Palette.veg.border,
      strongBorder: Palette.veg.primary,
      divider: '#E0EFE5',
      pillActive: Palette.veg.primary,
      pillActiveText: '#FFFFFF',
      tabActive: Palette.veg.primary,
      tabActiveIconColor: '#FFFFFF',
      tabBarBg: '#FFFFFF',
      tabInactive: Palette.charcoal,
      tabInactiveLabel: Palette.textSecondary,
      badgeBg: Palette.veg.primary,
      floatingBarBg: Palette.veg.primary,
      floatingBarCta: Palette.veg.primaryDark,
      floatingBarCtaText: '#FFFFFF',
      heroOverlay: 'rgba(14, 126, 56, 0.85)',
      statusBarStyle: 'light',
      cardBorderWidth: 1,
      ratingBadgeBg: '#1E6F37',
    };
  }

  return {
    brandId: 'tbh',
    isVegOnly: false,
    themeName: 'non-veg',
    headerBg: Palette.primary,
    headerText: '#FFFFFF',
    headerSubtext: '#FCE8F0',
    headerTitle: '#FFFFFF',
    headerBorder: Palette.primaryDark,
    primary: Palette.primary,
    primaryDark: Palette.primaryDark,
    primaryLight: Palette.primaryLight,
    primarySoft: Palette.primarySoft,
    primaryText: '#FFFFFF',
    charcoal: Palette.charcoal,
    darkBg: Palette.darkBg,
    textPrimary: Palette.textPrimary,
    textSecondary: Palette.textSecondary,
    accent: Palette.primary,
    accentGold: Palette.gold,
    background: Palette.mainBg,
    card: Palette.cardBg,
    border: Palette.border,
    strongBorder: Palette.primary,
    divider: Palette.divider,
    pillActive: Palette.primary,
    pillActiveText: '#FFFFFF',
    tabActive: Palette.primary,
    tabActiveIconColor: '#FFFFFF',
    tabBarBg: '#FFFFFF',
    tabInactive: Palette.charcoal,
    tabInactiveLabel: Palette.textSecondary,
    badgeBg: Palette.primary,
    floatingBarBg: Palette.charcoal,
    floatingBarCta: Palette.primary,
    floatingBarCtaText: '#FFFFFF',
    heroOverlay: 'rgba(41, 42, 53, 0.78)',
    statusBarStyle: 'light',
    cardBorderWidth: 1,
    ratingBadgeBg: '#1E6F37',
  };
}
